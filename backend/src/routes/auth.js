const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const pool = require('../config/db');
const { requireAuth, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const normalizeLkPhone = raw => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length === 11) return digits;
  if (digits.startsWith('0') && digits.length === 10) {
    return `94${digits.slice(1)}`;
  }
  if (digits.length === 9 && digits.startsWith('7')) {
    return `94${digits}`;
  }
  return digits;
};

const hashOtp = otp =>
  crypto.createHash('sha256').update(String(otp)).digest('hex');

const sendEmailOtp = async (toEmail, otp) => {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    throw new Error('Email SMTP is not configured (set SMTP_USER and SMTP_PASS in .env)');
  }
  const transporter = nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user, pass },
  });
  await transporter.sendMail({
    from: process.env.SMTP_FROM || user,
    to: toEmail,
    subject: 'SalesMart Verification Code',
    text: `Your SalesMart verification code is: ${otp}. Valid for 5 minutes.`,
    html: `<div style="font-family:sans-serif;padding:16px"><h2>SalesMart Verification</h2><p>Your verification code is:</p><h1 style="color:#16A34A;letter-spacing:4px">${otp}</h1><p>Valid for 5 minutes.</p></div>`,
  });
};

const resolveOtpTarget = body => {
  const rawEmail = String(body.email || '').trim().toLowerCase();
  if (rawEmail && rawEmail.includes('@')) {
    return { type: 'email', target: rawEmail };
  }
  const normalizedPhone = normalizeLkPhone(body.phone);
  if (normalizedPhone.length >= 11) {
    return { type: 'phone', target: normalizedPhone };
  }
  return null;
};

const VALID_USER_TYPES = [
  'admin',
  'reseller',
  'topseller',
  'authorized',
  'workers',
];
const VALID_STATUSES = ['active', 'inactive'];

const PUBLIC_USER_COLS =
  'user_id, username, firstname, lastname, email, phone, address, province, district, city, nic, user_type, status, created_at, updated_at';

// GET /api/auth/check-availability?username=...&email=...&phone=...
router.get('/check-availability', async (req, res) => {
  try {
    const username = String(req.query.username || '').trim();
    const email = String(req.query.email || '').trim().toLowerCase();
    const phone = String(req.query.phone || '').trim();

    const result = {
      usernameAvailable: null,
      emailAvailable: null,
      phoneAvailable: null,
    };

    if (username) {
      const [rows] = await pool.execute(
        'SELECT user_id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
        [username],
      );
      result.usernameAvailable = rows.length === 0;
    }
    if (email) {
      const [rows] = await pool.execute(
        'SELECT user_id FROM users WHERE LOWER(email) = ? LIMIT 1',
        [email],
      );
      result.emailAvailable = rows.length === 0;
    }
    if (phone) {
      const [rows] = await pool.execute(
        'SELECT user_id FROM users WHERE phone = ? LIMIT 1',
        [phone],
      );
      result.phoneAvailable = rows.length === 0;
    }

    return res.json(result);
  } catch (err) {
    console.error('Check availability error:', err);
    return res.status(500).json({ error: 'Failed to check availability' });
  }
});

// POST /api/auth/send-otp (supports phone SMS via Text.lk or email via SMTP)
router.post('/send-otp', async (req, res) => {
  try {
    const resolved = resolveOtpTarget(req.body);
    if (!resolved) {
      return res.status(400).json({
        error: 'Valid Sri Lankan phone number or email address is required',
      });
    }

    const { type, target } = resolved;

    const [recent] = await pool.execute(
      `SELECT otp_id, created_at FROM otp_codes
       WHERE phone = ? AND created_at > DATE_SUB(NOW(), INTERVAL 60 SECOND)
       ORDER BY otp_id DESC LIMIT 1`,
      [target],
    );
    if (recent.length > 0) {
      return res.status(429).json({
        error: 'Please wait 60 seconds before requesting another OTP',
      });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpHash = hashOtp(otp);

    await pool.execute(
      `INSERT INTO otp_codes (phone, otp_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
      [target, otpHash],
    );

    if (type === 'email') {
      await sendEmailOtp(target, otp);
      return res.json({ sent: true, type: 'email', target, expires_in: 300 });
    }

    const apiUrl =
      process.env.TEXTLK_API_URL || 'https://app.text.lk/api/v3/sms/send';
    const apiToken = process.env.TEXTLK_API_TOKEN;
    const senderId = process.env.TEXTLK_SENDER_ID || 'TextLKDemo';

    if (!apiToken) {
      return res.status(500).json({ error: 'SMS gateway is not configured' });
    }

    const smsRes = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        recipient: target,
        sender_id: senderId,
        type: 'plain',
        message: `Your SalesMart verification code is: ${otp}. Valid for 5 minutes.`,
      }),
    });

    const smsData = await smsRes.json().catch(() => ({}));
    if (!smsRes.ok || smsData.status === 'error') {
      console.error('Text.lk SMS error:', smsData);
      return res.status(502).json({
        error: smsData.message || 'Failed to send OTP SMS',
      });
    }

    return res.json({
      sent: true,
      type: 'phone',
      target,
      expires_in: 300,
    });
  } catch (err) {
    console.error('Send OTP error:', err);
    return res.status(500).json({ error: err.message || 'Failed to send OTP' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const resolved = resolveOtpTarget(req.body);
    const otp = String(req.body.otp || '').trim();
    if (!resolved || otp.length !== 6) {
      return res.status(400).json({ error: 'Phone/email and 6-digit OTP are required' });
    }

    const { target } = resolved;
    const [rows] = await pool.execute(
      `SELECT * FROM otp_codes
       WHERE phone = ? AND verified = 0
       ORDER BY otp_id DESC LIMIT 1`,
      [target],
    );
    if (rows.length === 0) {
      return res.status(400).json({ error: 'No pending OTP found' });
    }

    const record = rows[0];
    if (new Date(record.expires_at) < new Date()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }
    if (record.attempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Request a new OTP.' });
    }

    if (hashOtp(otp) !== record.otp_hash) {
      await pool.execute(
        'UPDATE otp_codes SET attempts = attempts + 1 WHERE otp_id = ?',
        [record.otp_id],
      );
      return res.status(400).json({ error: 'Invalid OTP code' });
    }

    await pool.execute(
      'UPDATE otp_codes SET verified = 1 WHERE otp_id = ?',
      [record.otp_id],
    );

    return res.json({ verified: true, target });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ error: 'Failed to verify OTP' });
  }
});

// POST /api/auth/login-otp (Passwordless login via Phone or Email OTP)
router.post('/login-otp', async (req, res) => {
  try {
    const identifier = String(req.body.identifier || '').trim();
    const otp = String(req.body.otp || '').trim();
    if (!identifier || otp.length !== 6) {
      return res.status(400).json({ error: 'Phone/email and 6-digit OTP are required' });
    }

    const isEmail = identifier.includes('@');
    const resolved = resolveOtpTarget(
      isEmail ? { email: identifier } : { phone: identifier },
    );
    if (!resolved) {
      return res.status(400).json({ error: 'Valid phone number or email is required' });
    }

    const [otpRows] = await pool.execute(
      `SELECT * FROM otp_codes
       WHERE phone = ? AND verified = 0
       ORDER BY otp_id DESC LIMIT 1`,
      [resolved.target],
    );
    if (otpRows.length === 0) {
      return res.status(400).json({ error: 'No pending OTP found' });
    }
    const record = otpRows[0];
    if (new Date(record.expires_at) < new Date()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }
    if (record.attempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Request a new OTP.' });
    }
    if (hashOtp(otp) !== record.otp_hash) {
      await pool.execute(
        'UPDATE otp_codes SET attempts = attempts + 1 WHERE otp_id = ?',
        [record.otp_id],
      );
      return res.status(400).json({ error: 'Invalid OTP code' });
    }

    const [users] = await pool.execute(
      `SELECT ${PUBLIC_USER_COLS} FROM users
       WHERE email = ? OR phone = ? LIMIT 1`,
      [identifier.toLowerCase(), identifier],
    );
    if (users.length === 0) {
      return res.status(404).json({ error: 'No account found with this phone or email' });
    }

    await pool.execute(
      'UPDATE otp_codes SET verified = 1 WHERE otp_id = ?',
      [record.otp_id],
    );

    const user = users[0];
    const token = jwt.sign(
      { user_id: user.user_id, username: user.username, user_type: user.user_type },
      JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '3650d' },
    );

    return res.json({ token, user });
  } catch (err) {
    console.error('Login OTP error:', err);
    return res.status(500).json({ error: 'Failed to login with OTP' });
  }
});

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
      city = null,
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
        (username, firstname, lastname, email, phone, address, city, password, nic, user_type, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        username.trim(),
        firstname.trim(),
        lastname.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        address,
        city ? city.trim() : null,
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
      { expiresIn: process.env.JWT_EXPIRES_IN || '3650d' },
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
      { expiresIn: process.env.JWT_EXPIRES_IN || '3650d' },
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

// POST /api/auth/push-token
router.post('/push-token', requireAuth, async (req, res) => {
  try {
    const { push_token } = req.body;
    await pool.execute('UPDATE users SET push_token = ? WHERE user_id = ?', [
      push_token || null,
      req.user.user_id,
    ]);
    return res.json({ ok: true });
  } catch (err) {
    console.error('Save push token error:', err);
    return res.status(500).json({ error: 'Failed to save push token' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });
    const [rows] = await pool.execute(
      'SELECT user_id FROM users WHERE email = ? LIMIT 1',
      [String(email).trim().toLowerCase()],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'No account found with that email' });
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    await pool.execute(
      'UPDATE users SET reset_otp = ?, reset_otp_expires = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE user_id = ?',
      [otp, rows[0].user_id],
    );
    try {
      await sendEmailOtp(String(email).trim().toLowerCase(), otp);
    } catch {
      // Email transport optional; OTP still stored
    }
    return res.json({ ok: true, message: 'Reset OTP sent to your email' });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Failed to send reset OTP' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'Email, OTP, and password (6+ chars) required' });
    }
    const [rows] = await pool.execute(
      `SELECT user_id FROM users
       WHERE email = ? AND reset_otp = ? AND reset_otp_expires > NOW()
       LIMIT 1`,
      [String(email).trim().toLowerCase(), String(otp).trim()],
    );
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }
    const hash = await bcrypt.hash(String(newPassword), 10);
    await pool.execute(
      'UPDATE users SET password_hash = ?, reset_otp = NULL, reset_otp_expires = NULL WHERE user_id = ?',
      [hash, rows[0].user_id],
    );
    return res.json({ ok: true });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Failed to reset password' });
  }
});

module.exports = router;

