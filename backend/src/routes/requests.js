const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/requests
router.get('/', async (req, res) => {
  try {
    await pool.execute(
      `UPDATE buyer_requests SET status = 'closed'
       WHERE status = 'open' AND expires_at IS NOT NULL AND expires_at < NOW()`,
    );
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

// GET /api/requests/my (Logged-in user's requests with status)
router.get('/my', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT * FROM buyer_requests WHERE buyer_id = ? ORDER BY created_at DESC',
      [req.user.user_id],
    );
    return res.json({ requests: rows });
  } catch (err) {
    console.error('My requests error:', err);
    return res.status(500).json({ error: 'Failed to load your requests' });
  }
});

// GET /api/requests/admin?status=pending
router.get('/admin', async (req, res) => {
  try {
    const status = String(req.query.status || '').trim();
    const where = [];
    const params = [];
    if (status && ['pending', 'open', 'rejected', 'closed'].includes(status)) {
      where.push('r.status = ?');
      params.push(status);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.execute(
      `SELECT r.*, u.username AS buyer_name, u.email AS buyer_email, u.phone AS buyer_phone
       FROM buyer_requests r
       JOIN users u ON u.user_id = r.buyer_id
       ${whereSql}
       ORDER BY r.created_at DESC`,
      params,
    );
    return res.json({ requests: rows });
  } catch (err) {
    console.error('Admin requests error:', err);
    return res.status(500).json({ error: 'Failed to load requests' });
  }
});

// PATCH /api/requests/admin/:id/review
router.patch('/admin/:id/review', async (req, res) => {
  try {
    const reqId = Number(req.params.id);
    const { action, reason = '' } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'action must be approve or reject' });
    }
    const cleanReason = String(reason || '').trim();
    if (action === 'reject' && !cleanReason) {
      return res.status(400).json({ error: 'Reject reason is required' });
    }
    const nextStatus = action === 'approve' ? 'open' : 'rejected';
    const [result] = await pool.execute(
      'UPDATE buyer_requests SET status = ?, reject_reason = ?, expires_at = CASE WHEN ? = "open" THEN DATE_ADD(NOW(), INTERVAL 49 DAY) ELSE expires_at END WHERE request_id = ?',
      [nextStatus, action === 'reject' ? cleanReason : null, nextStatus, reqId],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }
    return res.json({ ok: true, request_id: reqId, status: nextStatus });
  } catch (err) {
    console.error('Admin review request error:', err);
    return res.status(500).json({ error: 'Failed to review request' });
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

    if (!title || budget === undefined || budget === null || Number(budget) < 0) {
      return res.status(400).json({ error: 'title and valid budget are required' });
    }

    const [result] = await pool.execute(
      `INSERT INTO buyer_requests
        (buyer_id, title, category, budget, condition_pref, location, notes, status, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', DATE_ADD(NOW(), INTERVAL 49 DAY))`,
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
    return res.status(500).json({ error: err.message || 'Failed to post buyer request' });
  }
});

// PUT /api/requests/:id (Edit buyer request and send back to admin approval)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const {
      title,
      category = 'phone',
      budget,
      condition_pref = 'Any Clean Condition',
      location = 'Colombo',
      notes = '',
    } = req.body;

    if (!title || budget === undefined || budget === null || Number(budget) < 0) {
      return res.status(400).json({ error: 'title and valid budget are required' });
    }

    const [result] = await pool.execute(
      `UPDATE buyer_requests
       SET title = ?, category = ?, budget = ?, condition_pref = ?, location = ?, notes = ?,
           status = 'pending', reject_reason = NULL
       WHERE request_id = ? AND buyer_id = ?`,
      [
        title.trim(),
        category,
        Number(budget),
        condition_pref,
        location,
        notes,
        req.params.id,
        req.user.user_id,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }
    return res.json({ request_id: Number(req.params.id), status: 'pending' });
  } catch (err) {
    console.error('Update request error:', err);
    return res.status(500).json({ error: err.message || 'Failed to update buyer request' });
  }
});

// PATCH /api/requests/:id/status (Deactivate buyer request)
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['open', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'status must be open or closed' });
    }
    const [result] = await pool.execute(
      'UPDATE buyer_requests SET status = ? WHERE request_id = ? AND buyer_id = ?',
      [status, req.params.id, req.user.user_id],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }
    return res.json({ request_id: Number(req.params.id), status });
  } catch (err) {
    console.error('Update request status error:', err);
    return res.status(500).json({ error: 'Failed to update request status' });
  }
});

module.exports = router;

