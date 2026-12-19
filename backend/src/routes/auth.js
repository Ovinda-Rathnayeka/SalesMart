const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const VALID_USER_TYPES = [
  'admin',
  'reseller',
  'topseller',
  'authorized',
  'workers',
];
const VALID_STATUSES = ['active', 'inactive'];

const PUBLIC_USER_COLS =
  'user_id, username, firstname, lastname, email, phone, address, nic, user_type, status, created_at, updated_at';

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const {
      username,
      firstname,
      lastname,
      email,
      phone,
      address = null,
      password,
      nic = null,
      user_type = 'reseller',
      status = 'active',
    } = req.body;

    if (!username || !firstname || !lastname || !email || !phone || !password) {
      return res.status(400).json({
        error:
          'username, firstname, lastname, email, phone, and password are required',
      });
    }

    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters' });
    }

    if (!VALID_USER_TYPES.includes(user_type)) {
      return res.status(400).json({
        error: `user_type must be one of: ${VALID_USER_TYPES.join(', ')}`,
      });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res
        .status(400)
        .json({ error: 'status must be active or inactive' });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const [result] = await pool.execute(
      `INSERT INTO users
        (username, firstname, lastname, email, phone, address, password, nic, user_type, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        username.trim(),
        firstname.trim(),
        lastname.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        address,
        hashedPassword,
        nic ? nic.trim() : null,
        user_type,
        status,
      ],
    );

    const [rows] = await pool.execute(
      `SELECT ${PUBLIC_USER_COLS} FROM users WHERE user_id = ?`,
      [result.insertId],
    );
    const user = rows[0];

    const token = jwt.sign(
      {
        user_id: user.user_id,
        username: user.username,
        user_type: user.user_type,
      },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    );

    return res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res
        .status(409)
        .json({ error: 'Username, email, phone, or NIC already exists' });
    }
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res
        .status(400)
        .json({ error: 'identifier (email or username) and password required' });
    }

    const cleanId = String(identifier).trim();
    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email = ? OR username = ? LIMIT 1',
      [cleanId.toLowerCase(), cleanId],
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const userRow = rows[0];
    if (userRow.status !== 'active') {
      return res
        .status(403)
        .json({ error: 'Account is inactive. Contact SalesMart support.' });
    }

    const isMatch = await bcrypt.compare(String(password), userRow.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const { password: _removed, ...safeUser } = userRow;
    const token = jwt.sign(
      {
        user_id: safeUser.user_id,
        username: safeUser.username,
        user_type: safeUser.user_type,
      },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
    );

    return res.json({ token, user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT ${PUBLIC_USER_COLS} FROM users WHERE user_id = ? LIMIT 1`,
      [req.user.user_id],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: rows[0] });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Failed to load profile' });
  }
});

module.exports = router;

