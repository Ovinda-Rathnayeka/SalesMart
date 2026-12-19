const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/requests
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const where = ["r.status = 'open'"];
    const params = [];

    if (category && ['phone', 'part'].includes(category)) {
      where.push('r.category = ?');
      params.push(category);
    }

    const [rows] = await pool.execute(
      `SELECT r.*, u.username AS buyer_name
       FROM buyer_requests r
       JOIN users u ON u.user_id = r.buyer_id
       WHERE ${where.join(' AND ')}
       ORDER BY r.created_at DESC`,
      params,
    );
    return res.json({ requests: rows });
  } catch (err) {
    console.error('List requests error:', err);
    return res.status(500).json({ error: 'Failed to load buyer requests' });
  }
});

// POST /api/requests
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      title,
      category = 'phone',
      budget,
      condition_pref = 'Any Clean Condition',
      location = 'Colombo',
      notes = '',
    } = req.body;

    if (!title || !budget) {
      return res.status(400).json({ error: 'title and budget are required' });
    }

    const [result] = await pool.execute(
      `INSERT INTO buyer_requests
        (buyer_id, title, category, budget, condition_pref, location, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.user_id,
        title.trim(),
        category,
        Number(budget),
        condition_pref,
        location,
        notes,
      ],
    );

    return res.status(201).json({ request_id: result.insertId });
  } catch (err) {
    console.error('Create request error:', err);
    return res.status(500).json({ error: 'Failed to post buyer request' });
  }
});

module.exports = router;

