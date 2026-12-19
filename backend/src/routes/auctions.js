const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/auctions (Live Sunday Night Auctions with recent bids)
router.get('/', async (_req, res) => {
  try {
    const [auctions] = await pool.execute(
      `SELECT a.*, u.username AS seller_name
       FROM auctions a
       JOIN users u ON u.user_id = a.seller_id
       WHERE a.status = 'live' AND a.ends_at > NOW()
       ORDER BY a.ends_at ASC`,
    );

    const results = await Promise.all(
      auctions.map(async auc => {
        const [bids] = await pool.execute(
          `SELECT b.bid_id, b.amount, b.created_at, u.username AS bidder
           FROM bids b
           JOIN users u ON u.user_id = b.bidder_id
           WHERE b.auction_id = ?
           ORDER BY b.amount DESC, b.created_at DESC
           LIMIT 5`,
          [auc.auction_id],
        );
        return { ...auc, bids };
      }),
    );

    return res.json({ auctions: results });
  } catch (err) {
    console.error('List auctions error:', err);
    return res.status(500).json({ error: 'Failed to load live auctions' });
  }
});

// POST /api/auctions/:id/bid (Atomic live bid + Socket.io broadcast)
router.post('/:id/bid', requireAuth, async (req, res) => {
  const connection = await pool.getConnection();
  try {
    const auctionId = Number(req.params.id);
    const amount = Number(req.body.amount);
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Valid bid amount required' });
    }

    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT * FROM auctions WHERE auction_id = ? FOR UPDATE',
      [auctionId],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Auction not found' });
    }

    const auc = rows[0];
    if (auc.status !== 'live' || new Date(auc.ends_at) <= new Date()) {
      await connection.rollback();
      return res.status(400).json({ error: 'Auction has ended' });
    }

    if (amount <= Number(auc.current_bid)) {
      await connection.rollback();
      return res
        .status(400)
        .json({ error: `Bid must exceed $${auc.current_bid}` });
    }

    await connection.execute(
      'UPDATE auctions SET current_bid = ? WHERE auction_id = ?',
      [amount, auctionId],
    );
    const [bidRes] = await connection.execute(
      'INSERT INTO bids (auction_id, bidder_id, amount) VALUES (?, ?, ?)',
      [auctionId, req.user.user_id, amount],
    );
    await connection.commit();

    const bidPayload = {
      bid_id: bidRes.insertId,
      auction_id: auctionId,
      bidder: req.user.username,
      amount,
      created_at: new Date().toISOString(),
    };

    const io = req.app.get('io');
    if (io) {
      io.to(`auction:${auctionId}`).emit('new_bid', bidPayload);
    }

    return res.status(201).json(bidPayload);
  } catch (err) {
    await connection.rollback();
    console.error('Place bid error:', err);
    return res.status(500).json({ error: 'Failed to place bid' });
  } finally {
    connection.release();
  }
});

module.exports = router;

