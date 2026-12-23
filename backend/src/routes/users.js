const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

const PUBLIC_USER_COLS =
  'user_id, username, firstname, lastname, email, phone, address, province, district, city, nic, user_type, status, created_at, updated_at';

// GET /api/users (Admin / Workers)
router.get('/', requireAuth, requireRole('admin', 'workers'), async (req, res) => {
  try {
    const { user_type, status } = req.query;
    const where = [];
    const params = [];

    if (user_type) {
      where.push('user_type = ?');
      params.push(user_type);
    }
    if (status) {
      where.push('status = ?');
      params.push(status);
    }

    const sql = `SELECT ${PUBLIC_USER_COLS} FROM users ${
      where.length ? `WHERE ${where.join(' AND ')}` : ''
    } ORDER BY created_at DESC`;
    const [rows] = await pool.execute(sql, params);
    return res.json({ users: rows });
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// PATCH /api/users/:id/status (Admin / Workers)
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin', 'workers'),
  async (req, res) => {
    try {
      const { status } = req.body;
      if (!['active', 'inactive'].includes(status)) {
        return res
          .status(400)
          .json({ error: 'status must be active or inactive' });
      }
      await pool.execute('UPDATE users SET status = ? WHERE user_id = ?', [
        status,
        req.params.id,
      ]);
      const [rows] = await pool.execute(
        `SELECT ${PUBLIC_USER_COLS} FROM users WHERE user_id = ?`,
        [req.params.id],
      );
      if (rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      return res.json({ user: rows[0] });
    } catch (err) {
      console.error('Update user status error:', err);
      return res.status(500).json({ error: 'Failed to update status' });
    }
  },
);

// PATCH /api/users/me (Update own profile / password)
router.patch('/me', requireAuth, async (req, res) => {
  try {
    const { firstname, lastname, phone, address, province, district, city, nic, password } = req.body;
    const fields = [];
    const params = [];

    if (firstname) {
      fields.push('firstname = ?');
      params.push(firstname.trim());
    }
    if (lastname) {
      fields.push('lastname = ?');
      params.push(lastname.trim());
    }
    if (phone) {
      fields.push('phone = ?');
      params.push(phone.trim());
    }
    if (address !== undefined) {
      fields.push('address = ?');
      params.push(address);
    }
    if (province !== undefined) {
      fields.push('province = ?');
      params.push(province ? String(province).trim() : null);
    }
    if (district !== undefined) {
      fields.push('district = ?');
      params.push(district ? String(district).trim() : null);
    }
    if (city !== undefined) {
      fields.push('city = ?');
      params.push(city ? String(city).trim() : null);
    }
    if (nic !== undefined) {
      const cleanNic = String(nic || '').trim();
      fields.push('nic = ?');
      params.push(cleanNic ? cleanNic : null);
    }
    if (password) {
      if (String(password).length < 6) {
        return res
          .status(400)
          .json({ error: 'Password must be at least 6 characters' });
      }
      fields.push('password = ?');
      params.push(await bcrypt.hash(String(password), 10));
    }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(req.user.user_id);
    await pool.execute(
      `UPDATE users SET ${fields.join(', ')} WHERE user_id = ?`,
      params,
    );

    const [rows] = await pool.execute(
      `SELECT ${PUBLIC_USER_COLS} FROM users WHERE user_id = ?`,
      [req.user.user_id],
    );
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
});

module.exports = router;

