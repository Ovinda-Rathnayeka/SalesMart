const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/chat/conversations
router.get('/conversations', requireAuth, async (req, res) => {
  try {
    const uid = req.user.user_id;
    const [rows] = await pool.execute(
      `SELECT c.conversation_id, c.context_title, c.updated_at,
              CASE WHEN c.buyer_id = ? THEN s.username ELSE b.username END AS peer_name,
              (SELECT text FROM messages m WHERE m.conversation_id = c.conversation_id ORDER BY m.created_at DESC LIMIT 1) AS last_message
       FROM conversations c
       JOIN users b ON b.user_id = c.buyer_id
       JOIN users s ON s.user_id = c.seller_id
       WHERE c.buyer_id = ? OR c.seller_id = ?
       ORDER BY c.updated_at DESC`,
      [uid, uid, uid],
    );
    return res.json({ conversations: rows });
  } catch (err) {
    console.error('List conversations error:', err);
    return res.status(500).json({ error: 'Failed to load conversations' });
  }
});

// POST /api/chat/conversations
router.post('/conversations', requireAuth, async (req, res) => {
  try {
    let { seller_id, peer_username, context_title } = req.body;
    const buyer_id = req.user.user_id;
    if (!seller_id && peer_username) {
      const [uRows] = await pool.execute(
        'SELECT user_id FROM users WHERE username = ? LIMIT 1',
        [String(peer_username).trim()],
      );
      if (uRows.length > 0) {
        seller_id = uRows[0].user_id;
      }
    }
    if (!seller_id || !context_title) {
      return res
        .status(400)
        .json({ error: 'seller_id (or peer_username) and context_title required' });
    }

    const [existing] = await pool.execute(
      `SELECT conversation_id FROM conversations
       WHERE buyer_id = ? AND seller_id = ? AND context_title = ? LIMIT 1`,
      [buyer_id, seller_id, context_title],
    );
    if (existing.length > 0) {
      return res.json({ conversation_id: existing[0].conversation_id });
    }

    const [result] = await pool.execute(
      `INSERT INTO conversations (buyer_id, seller_id, context_title)
       VALUES (?, ?, ?)`,
      [buyer_id, seller_id, context_title],
    );
    return res.status(201).json({ conversation_id: result.insertId });
  } catch (err) {
    console.error('Create conversation error:', err);
    return res.status(500).json({ error: 'Failed to start conversation' });
  }
});

// GET /api/chat/conversations/:id/messages
router.get('/conversations/:id/messages', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT m.message_id, m.sender_id, m.text, m.created_at, u.username AS sender_name
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.conversation_id = ?
       ORDER BY m.created_at ASC`,
      [req.params.id],
    );
    return res.json({ messages: rows });
  } catch (err) {
    console.error('Get messages error:', err);
    return res.status(500).json({ error: 'Failed to load messages' });
  }
});

// POST /api/chat/conversations/:id/messages
router.post('/conversations/:id/messages', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Message text is required' });
    }
    const conversationId = Number(req.params.id);

    const [result] = await pool.execute(
      'INSERT INTO messages (conversation_id, sender_id, text) VALUES (?, ?, ?)',
      [conversationId, req.user.user_id, text.trim()],
    );
    await pool.execute(
      'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE conversation_id = ?',
      [conversationId],
    );

    const msgPayload = {
      message_id: result.insertId,
      conversation_id: conversationId,
      sender_id: req.user.user_id,
      sender_name: req.user.username,
      text: text.trim(),
      created_at: new Date().toISOString(),
    };

    const io = req.app.get('io');
    if (io) {
      io.to(`chat:${conversationId}`).emit('new_message', msgPayload);
    }

    return res.status(201).json(msgPayload);
  } catch (err) {
    console.error('Send message error:', err);
    return res.status(500).json({ error: 'Failed to send message' });
  }
});

module.exports = router;

