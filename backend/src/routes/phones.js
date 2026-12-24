const express = require('express');
const path = require('path');
const nodemailer = require('nodemailer');
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials:
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
});

const signSingleUrl = async url => {
  if (!url || typeof url !== 'string') return url;
  const bucket = process.env.S3_BUCKET_NAME;
  if (!bucket || !url.includes(`${bucket}.s3.`)) return url;
  try {
    const key = new URL(url).pathname.replace(/^\/+/, '');
    if (!key) return url;
    return await getSignedUrl(
      s3Client,
      new GetObjectCommand({ Bucket: bucket, Key: key }),
      { expiresIn: 3600 },
    );
  } catch {
    return url;
  }
};

const signImageUrl = async raw => {
  if (!raw || typeof raw !== 'string') return raw;
  if (raw.trim().startsWith('[')) {
    try {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        const signed = await Promise.all(arr.map(signSingleUrl));
        return JSON.stringify(signed);
      }
    } catch {
      // fall through
    }
  }
  return signSingleUrl(raw);
};

let cachedFallbackCatalog = null;
const getFallbackCatalog = () => {
  if (!cachedFallbackCatalog) {
    cachedFallbackCatalog = require(path.join(
      __dirname,
      '..',
      'data',
      'phoneCatalog.json',
    ));
  }
  return cachedFallbackCatalog;
};

const normalizeCatalogName = value => {
  const cleaned = String(value || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!cleaned) return '';
  // If user typed all lowercase (e.g. "samsung" or "galaxy s25"), capitalize words cleanly
  if (cleaned === cleaned.toLowerCase()) {
    return cleaned.replace(/\b\w/g, ch => ch.toUpperCase());
  }
  return cleaned;
};

const levenshtein = (a, b) => {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      dp[j] =
        a[i - 1] === b[j - 1]
          ? prev
          : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[n];
};

const fuzzyMatchScore = (candidate, query) => {
  const c = candidate.toLowerCase();
  const q = query.toLowerCase();
  if (!q) return 0;
  if (c === q) return 0;
  if (c.startsWith(q)) return 1;
  if (c.includes(q)) return 2;
  if (q.length < 3) return -1;

  // Check edit distance against whole name or individual tokens/prefixes (e.g. "Samung" -> "Samsung")
  if (levenshtein(c, q) <= 2) return 3;
  for (const token of c.split(/\s+/)) {
    const slice = token.slice(0, Math.max(q.length + 1, token.length));
    if (levenshtein(slice, q) <= 2 || levenshtein(token, q) <= 2) {
      return 4;
    }
  }
  return -1;
};

const maskImei = imei => `${imei.slice(0, 6)}••••${imei.slice(-4)}`;

const formatAd = row => ({
  ...row,
  negotiate: Boolean(row.negotiate),
  front_cam_replaced: Boolean(row.front_cam_replaced),
  back_cam_replaced: Boolean(row.back_cam_replaced),
  back_glass_replaced: Boolean(row.back_glass_replaced),
  display_replaced: Boolean(row.display_replaced),
  battery_replaced: Boolean(row.battery_replaced),
  face_id_working: Boolean(row.face_id_working),
  imei_masked: maskImei(row.imei),
  imei: undefined,
});

// GET /api/phones (Public mobile_ads feed with filters)
router.get('/', async (req, res) => {
  try {
    await pool.execute(
      `UPDATE mobile_ads
       SET ad_status = 'deactive',
           deactive_reason = COALESCE(deactive_reason, 'Expired (30 days)')
       WHERE ad_status = 'active' AND expires_at IS NOT NULL AND expires_at < NOW()`,
    );
    const {
      condition,
      brandId,
      city,
      series,
      minPrice,
      maxPrice,
      search,
      sort = 'latest',
      noReplacedParts,
      faceIdOnly,
    } = req.query;

    const where = ["m.ad_status = 'active'"];
    const params = [];

    if (condition && ['brand_new', 'second_hand'].includes(condition)) {
      where.push('m.condition_type = ?');
      params.push(condition);
    }
    if (brandId) {
      where.push('m.brand_id = ?');
      params.push(Number(brandId));
    }
    if (city) {
      where.push('LOWER(u.city) LIKE LOWER(?)');
      params.push(`%${String(city).trim()}%`);
    }
    if (series) {
      where.push('COALESCE(pm.name, m.model) LIKE ?');
      params.push(`%iPhone ${series}%`);
    }
    if (minPrice) {
      where.push('m.price >= ?');
      params.push(Number(minPrice));
    }
    if (maxPrice) {
      where.push('m.price <= ?');
      params.push(Number(maxPrice));
    }
    if (noReplacedParts === 'true') {
      where.push(
        'm.front_cam_replaced = 0 AND m.back_cam_replaced = 0 AND m.back_glass_replaced = 0 AND m.display_replaced = 0 AND m.battery_replaced = 0',
      );
    }
    if (faceIdOnly === 'true') {
      where.push('m.face_id_working = 1');
    }
    if (search) {
      where.push('(m.title LIKE ? OR m.color LIKE ? OR u.username LIKE ?)');
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    let orderBy = 'm.created_at DESC';
    if (sort === 'price_asc') orderBy = 'm.price ASC';
    if (sort === 'price_desc') orderBy = 'm.price DESC';
    if (sort === 'popular') orderBy = 'm.view_count DESC';

    const [rows] = await pool.execute(
      `SELECT m.*,
              COALESCE(pb.name, m.brand_name) AS brand_name,
              COALESCE(pm.name, m.model) AS model,
              u.username AS seller_name, u.phone AS seller_phone, u.city AS seller_city, u.user_type AS seller_type
       FROM mobile_ads m
       JOIN users u ON u.user_id = m.user_id
       LEFT JOIN phone_brands pb ON pb.brand_id = m.brand_id
       LEFT JOIN phone_models pm ON pm.model_id = m.model_id
       WHERE ${where.join(' AND ')}
       ORDER BY ${orderBy}`,
      params,
    );

    const formatted = await Promise.all(
      rows.map(async r => ({
        ...formatAd(r),
        image_url: await signImageUrl(r.image_url),
      })),
    );
    return res.json({ phones: formatted });
  } catch (err) {
    console.error('List mobile_ads error:', err);
    return res.status(500).json({ error: 'Failed to load mobile ads' });
  }
});

// GET /api/phones/my-ads (Seller's active, pending, deactive, rejected, deleted ads)
router.get('/my-ads', requireAuth, async (req, res) => {
  try {
    await pool.execute(
      `UPDATE mobile_ads
       SET ad_status = 'deactive',
           deactive_reason = COALESCE(deactive_reason, 'Expired (30 days)')
       WHERE user_id = ? AND ad_status = 'active' AND expires_at IS NOT NULL AND expires_at < NOW()`,
      [req.user.user_id],
    );
    const [rows] = await pool.execute(
      `SELECT m.*,
              COALESCE(pb.name, m.brand_name) AS brand_name,
              COALESCE(pm.name, m.model) AS model
       FROM mobile_ads m
       LEFT JOIN phone_brands pb ON pb.brand_id = m.brand_id
       LEFT JOIN phone_models pm ON pm.model_id = m.model_id
       WHERE m.user_id = ?
       ORDER BY m.created_at DESC`,
      [req.user.user_id],
    );
    return res.json({ ads: rows.map(formatAd) });
  } catch (err) {
    console.error('My ads error:', err);
    return res.status(500).json({ error: 'Failed to fetch your ads' });
  }
});

// GET /api/phones/brands (Case-insensitive & fuzzy search, popular first)
router.get('/brands', async (req, res) => {
  const search = String(req.query.search || '').trim();
  try {
    const [allRows] = await pool.execute(
      `SELECT brand_id, name, is_popular, sort_order
       FROM phone_brands
       ORDER BY is_popular DESC, sort_order ASC, name ASC`,
    );
    if (allRows.length > 0) {
      const matched = search
        ? allRows
            .map(r => ({
              row: r,
              score: fuzzyMatchScore(r.name, search),
            }))
            .filter(item => item.score >= 0)
            .sort(
              (a, b) =>
                a.score - b.score ||
                Number(b.row.is_popular) - Number(a.row.is_popular) ||
                a.row.sort_order - b.row.sort_order ||
                a.row.name.localeCompare(b.row.name),
            )
            .map(item => item.row)
        : allRows;

      return res.json({
        brands: matched.slice(0, 30).map(r => ({
          brand_id: r.brand_id,
          name: r.name,
          is_popular: Boolean(r.is_popular),
        })),
      });
    }
  } catch (err) {
    console.warn('DB brands lookup failed, using fallback JSON:', err.message);
  }

  const { brands } = getFallbackCatalog();
  const filtered = (
    search
      ? brands
          .map(b => ({ b, score: fuzzyMatchScore(b.name, search) }))
          .filter(x => x.score >= 0)
          .sort(
            (a, b) =>
              a.score - b.score ||
              Number(b.b.is_popular) - Number(a.b.is_popular) ||
              a.b.sort_order - b.b.sort_order ||
              a.b.name.localeCompare(b.b.name),
          )
          .map(x => x.b)
      : [...brands].sort(
          (a, b) =>
            Number(b.is_popular) - Number(a.is_popular) ||
            a.sort_order - b.sort_order ||
            a.name.localeCompare(b.name),
        )
  )
    .slice(0, 30)
    .map((b, idx) => ({
      brand_id: idx + 1,
      name: b.name,
      is_popular: Boolean(b.is_popular),
    }));
  return res.json({ brands: filtered });
});

// GET /api/phones/models?brand=Apple&search=15&limit=30
router.get('/models', async (req, res) => {
  const brand = String(req.query.brand || '').trim();
  const search = String(req.query.search || '').trim();
  const limit = Math.min(Math.max(Number(req.query.limit) || 40, 1), 200);

  try {
    let matchedBrandId = null;
    if (brand) {
      const [bRows] = await pool.execute(
        'SELECT brand_id, name FROM phone_brands ORDER BY is_popular DESC, sort_order ASC',
      );
      const exact = bRows.find(
        b => b.name.toLowerCase() === brand.toLowerCase(),
      );
      if (exact) {
        matchedBrandId = exact.brand_id;
      } else {
        const fuzzy = bRows
          .map(b => ({ b, score: fuzzyMatchScore(b.name, brand) }))
          .filter(x => x.score >= 0)
          .sort((a, b) => a.score - b.score);
        if (fuzzy.length > 0) {
          matchedBrandId = fuzzy[0].b.brand_id;
        } else {
          return res.json({ models: [] });
        }
      }
    }

    const where = [];
    const params = [];
    if (matchedBrandId) {
      where.push('m.brand_id = ?');
      params.push(matchedBrandId);
    }
    if (search) {
      where.push('LOWER(m.name) LIKE LOWER(?)');
      params.push(`%${search}%`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    let [rows] = await pool.execute(
      `SELECT m.model_id, m.name, m.released_year, m.is_popular, b.name AS brand_name
       FROM phone_models m
       JOIN phone_brands b ON b.brand_id = m.brand_id
       ${whereSql}
       ORDER BY m.is_popular DESC, m.released_year DESC, m.name ASC
       LIMIT ${limit}`,
      params,
    );

    // Fuzzy fallback when exact substring returns empty for a typo query
    if (rows.length === 0 && search.length >= 3 && matchedBrandId) {
      const [brandModels] = await pool.execute(
        `SELECT m.model_id, m.name, m.released_year, m.is_popular, b.name AS brand_name
         FROM phone_models m
         JOIN phone_brands b ON b.brand_id = m.brand_id
         WHERE m.brand_id = ?
         ORDER BY m.is_popular DESC, m.released_year DESC, m.name ASC`,
        [matchedBrandId],
      );
      rows = brandModels
        .map(r => ({ r, score: fuzzyMatchScore(r.name, search) }))
        .filter(x => x.score >= 0)
        .sort(
          (a, b) =>
            a.score - b.score ||
            Number(b.r.is_popular) - Number(a.r.is_popular) ||
            (b.r.released_year || 0) - (a.r.released_year || 0),
        )
        .slice(0, limit)
        .map(x => x.r);
    }

    if (rows.length > 0 || matchedBrandId) {
      return res.json({
        models: rows.map(r => ({
          model_id: r.model_id,
          name: r.name,
          released_year: r.released_year,
          is_popular: Boolean(r.is_popular),
          brand_name: r.brand_name,
        })),
      });
    }
  } catch (err) {
    console.warn('DB models lookup failed, using fallback JSON:', err.message);
  }

  const { models } = getFallbackCatalog();
  const filtered = models
    .filter(m => {
      if (brand && fuzzyMatchScore(m.brand, brand) < 0) return false;
      if (search && fuzzyMatchScore(m.name, search) < 0) return false;
      return true;
    })
    .sort(
      (a, b) =>
        (search ? fuzzyMatchScore(a.name, search) - fuzzyMatchScore(b.name, search) : 0) ||
        Number(b.is_popular) - Number(a.is_popular) ||
        (b.released_year || 0) - (a.released_year || 0) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit)
    .map((m, idx) => ({
      model_id: idx + 1,
      name: m.name,
      released_year: m.released_year,
      is_popular: Boolean(m.is_popular),
      brand_name: m.brand,
    }));
  return res.json({ models: filtered });
});

// POST /api/phones/generate-description (AI description via Gemini)
router.post('/generate-description', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Gemini API key is not configured' });
    }
    const d = req.body || {};
    const prompt = `Format the following phone listing details as a clean, attractive, short bulleted spec list (using "•" bullets, 1 short intro line, no markdown bolding **):
Brand: ${d.brandName || ''}
Model: ${d.model || ''}
Condition: ${d.condition === 'brand_new' ? 'Brand New' : 'Second-Hand / Used'}
Storage: ${d.storage || ''} | RAM: ${d.ramGb || ''}GB | Color: ${d.colorFinish || ''}
Battery Health: ${d.batteryHealth || ''}%
Warranty: ${d.warranty || 'None'}
Price: Rs. ${d.price || ''}
Device Check: Front Cam (${d.frontCam || 'working'}), Back Cam (${d.backCam || 'working'}), Back Glass (${d.backGlass || 'working'}), Display (${d.displayStatus || 'working'}), Battery (${d.batteryStatus || 'working'}), Face ID (${d.faceIdStatus || 'working'}), Motherboard (${d.motherboardStatus || 'working'})
Connectivity: ${d.networkSupport || '5G'}, ${d.simType || 'Physical SIM'}, Wi-Fi (${d.wifiWorking ? 'working' : 'not working'}), Bluetooth (${d.bluetoothWorking ? 'working' : 'not working'}).`;

    const gemRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      },
    );
    const gemData = await gemRes.json().catch(() => ({}));
    const text =
      gemData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    if (!gemRes.ok || !text) {
      return res.status(502).json({
        error: gemData?.error?.message || 'Failed to generate description',
      });
    }
    return res.json({ description: text });
  } catch (err) {
    console.error('Gemini description error:', err);
    return res.status(500).json({ error: 'Failed to generate description' });
  }
});

// GET /api/phones/admin/ads?status=pending
router.get('/admin/ads', async (req, res) => {
  try {
    const status = String(req.query.status || '').trim();
    const where = [];
    const params = [];
    if (status && ['pending', 'active', 'rejected', 'deactive', 'deleted'].includes(status)) {
      where.push('m.ad_status = ?');
      params.push(status);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [rows] = await pool.execute(
      `SELECT m.*,
              COALESCE(pb.name, m.brand_name) AS brand_name,
              COALESCE(pm.name, m.model) AS model,
              u.username AS seller_name, u.email AS seller_email,
              u.phone AS seller_phone, u.city AS seller_city
       FROM mobile_ads m
       JOIN users u ON u.user_id = m.user_id
       LEFT JOIN phone_brands pb ON pb.brand_id = m.brand_id
       LEFT JOIN phone_models pm ON pm.model_id = m.model_id
       ${whereSql}
       ORDER BY m.created_at DESC`,
      params,
    );
    const formatted = await Promise.all(
      rows.map(async r => ({
        ...formatAd(r),
        image_url: await signImageUrl(r.image_url),
      })),
    );
    return res.json({ ads: formatted });
  } catch (err) {
    console.error('Admin list ads error:', err);
    return res.status(500).json({ error: 'Failed to load ads for admin' });
  }
});

// PATCH /api/phones/admin/ads/:id/review
router.patch('/admin/ads/:id/review', async (req, res) => {
  try {
    const adId = Number(req.params.id);
    const { action, reason = '' } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'action must be approve or reject' });
    }
    const cleanReason = String(reason || '').trim();
    if (action === 'reject' && !cleanReason) {
      return res.status(400).json({ error: 'Reject reason is required' });
    }

    const [rows] = await pool.execute(
      `SELECT m.ad_id, m.user_id, m.title, u.email, u.phone, u.firstname
       FROM mobile_ads m
       JOIN users u ON u.user_id = m.user_id
       WHERE m.ad_id = ? LIMIT 1`,
      [adId],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    const ad = rows[0];
    const nextStatus = action === 'approve' ? 'active' : 'rejected';

    await pool.execute(
      `UPDATE mobile_ads
       SET ad_status = ?,
           reject_reason = ?,
           deactive_reason = NULL,
           expires_at = CASE WHEN ? = 'active' THEN DATE_ADD(NOW(), INTERVAL 30 DAY) ELSE expires_at END
       WHERE ad_id = ?`,
      [nextStatus, action === 'reject' ? cleanReason : null, nextStatus, adId],
    );

    const subject =
      action === 'approve'
        ? `SalesMart: Your ad "${ad.title}" is Approved!`
        : `SalesMart: Your ad "${ad.title}" was Rejected`;
    const messageText =
      action === 'approve'
        ? `Hi ${ad.firstname || 'Seller'}, great news! Your SalesMart ad "${ad.title}" has been approved and is now live.`
        : `Hi ${ad.firstname || 'Seller'}, your SalesMart ad "${ad.title}" was rejected. Reason: ${cleanReason}`;

    let emailSent = false;
    let smsSent = false;

    if (ad.email && process.env.SMTP_USER && process.env.SMTP_PASS) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: ad.email,
          subject,
          text: messageText,
        });
        emailSent = true;
      } catch (e) {
        console.warn('Admin review email failed:', e.message);
      }
    }

    if (ad.phone && process.env.TEXTLK_API_TOKEN) {
      try {
        const digits = String(ad.phone).replace(/\D/g, '');
        const recipient =
          digits.startsWith('0') && digits.length === 10
            ? `94${digits.slice(1)}`
            : digits;
        const smsRes = await fetch(
          process.env.TEXTLK_API_URL || 'https://app.text.lk/api/v3/sms/send',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${process.env.TEXTLK_API_TOKEN}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              recipient,
              sender_id: process.env.TEXTLK_SENDER_ID || 'TextLKDemo',
              type: 'plain',
              message: messageText,
            }),
          },
        );
        if (smsRes.ok) smsSent = true;
      } catch (e) {
        console.warn('Admin review SMS failed:', e.message);
      }
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('ad_reviewed', {
        ad_id: adId,
        user_id: ad.user_id,
        title: ad.title,
        ad_status: nextStatus,
        reject_reason: action === 'reject' ? cleanReason : null,
      });
    }

    return res.json({
      ok: true,
      ad_id: adId,
      ad_status: nextStatus,
      emailSent,
      smsSent,
    });
  } catch (err) {
    console.error('Admin review error:', err);
    return res.status(500).json({ error: 'Failed to review ad' });
  }
});

// GET /api/phones/:id (Single ad details + increment view_count)
router.get('/:id', async (req, res) => {
  try {
    const adId = Number(req.params.id);
    await pool.execute(
      'UPDATE mobile_ads SET view_count = view_count + 1 WHERE ad_id = ?',
      [adId],
    );

    const [rows] = await pool.execute(
      `SELECT m.*,
              COALESCE(pb.name, m.brand_name) AS brand_name,
              COALESCE(pm.name, m.model) AS model,
              u.username AS seller_name, u.phone AS seller_phone, u.city AS seller_city, u.user_type AS seller_type
       FROM mobile_ads m
       JOIN users u ON u.user_id = m.user_id
       LEFT JOIN phone_brands pb ON pb.brand_id = m.brand_id
       LEFT JOIN phone_models pm ON pm.model_id = m.model_id
       WHERE m.ad_id = ? LIMIT 1`,
      [adId],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    return res.json({ phone: formatAd(rows[0]) });
  } catch (err) {
    console.error('Get ad error:', err);
    return res.status(500).json({ error: 'Failed to load ad' });
  }
});

// POST /api/phones (Create new mobile_ads listing)
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      brand_id = null,
      model_id = null,
      brand_name = 'Apple',
      model,
      title,
      description = '',
      price,
      negotiate = false,
      condition_type,
      storage_gb,
      ram_gb = null,
      color,
      battery_health = 100,
      warranty = null,
      imei,
      front_cam_replaced = false,
      back_cam_replaced = false,
      back_glass_replaced = false,
      display_replaced = false,
      battery_replaced = false,
      face_id_working = true,
      image_url = null,
    } = req.body;

    const cleanImei = String(imei || '').replace(/\D/g, '');
    if (cleanImei.length !== 15) {
      return res.status(400).json({ error: 'Valid 15-digit IMEI is required' });
    }

    let resolvedBrandId = brand_id ? Number(brand_id) : null;
    let resolvedBrandName = normalizeCatalogName(brand_name) || 'Apple';
    let resolvedModelId = model_id ? Number(model_id) : null;
    let resolvedModelName = normalizeCatalogName(model);

    if (!resolvedModelName || !condition_type || !storage_gb || !color || !price) {
      return res.status(400).json({ error: 'Missing required phone details' });
    }

    if (resolvedModelId) {
      const [mRows] = await pool.execute(
        `SELECT m.model_id, m.brand_id, m.name AS model_name, b.name AS brand_name
         FROM phone_models m
         JOIN phone_brands b ON b.brand_id = m.brand_id
         WHERE m.model_id = ? LIMIT 1`,
        [resolvedModelId],
      );
      if (mRows.length > 0) {
        resolvedModelId = mRows[0].model_id;
        resolvedModelName = mRows[0].model_name;
        resolvedBrandId = mRows[0].brand_id;
        resolvedBrandName = mRows[0].brand_name;
      } else {
        resolvedModelId = null;
      }
    }

    if (resolvedBrandId) {
      const [bRows] = await pool.execute(
        'SELECT brand_id, name FROM phone_brands WHERE brand_id = ? LIMIT 1',
        [resolvedBrandId],
      );
      if (bRows.length > 0) {
        resolvedBrandName = bRows[0].name;
      } else {
        resolvedBrandId = null;
      }
    }

    // Case-insensitive lookup or auto-insert brand into phone_brands
    if (!resolvedBrandId && resolvedBrandName) {
      const [bRows] = await pool.execute(
        'SELECT brand_id, name FROM phone_brands WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1',
        [resolvedBrandName],
      );
      if (bRows.length > 0) {
        resolvedBrandId = bRows[0].brand_id;
        resolvedBrandName = bRows[0].name;
      } else {
        await pool.execute(
          'INSERT IGNORE INTO phone_brands (name, is_popular, sort_order) VALUES (?, 0, 100)',
          [resolvedBrandName],
        );
        const [insertedBrand] = await pool.execute(
          'SELECT brand_id, name FROM phone_brands WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1',
          [resolvedBrandName],
        );
        if (insertedBrand.length > 0) {
          resolvedBrandId = insertedBrand[0].brand_id;
          resolvedBrandName = insertedBrand[0].name;
        }
      }
    }

    // Case-insensitive lookup or auto-insert model into phone_models
    if (!resolvedModelId && resolvedBrandId && resolvedModelName) {
      const [mRows] = await pool.execute(
        'SELECT model_id, name FROM phone_models WHERE brand_id = ? AND LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1',
        [resolvedBrandId, resolvedModelName],
      );
      if (mRows.length > 0) {
        resolvedModelId = mRows[0].model_id;
        resolvedModelName = mRows[0].name;
      } else {
        await pool.execute(
          'INSERT IGNORE INTO phone_models (brand_id, name, released_year, is_popular) VALUES (?, ?, ?, 0)',
          [resolvedBrandId, resolvedModelName, new Date().getFullYear()],
        );
        const [insertedModel] = await pool.execute(
          'SELECT model_id, name FROM phone_models WHERE brand_id = ? AND LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1',
          [resolvedBrandId, resolvedModelName],
        );
        if (insertedModel.length > 0) {
          resolvedModelId = insertedModel[0].model_id;
          resolvedModelName = insertedModel[0].name;
        }
      }
    }

    const finalTitle =
      title && title.trim()
        ? title.trim()
        : `${resolvedModelName} ${storage_gb}GB (${
            condition_type === 'brand_new' ? 'Brand New' : 'Used'
          })`;
    const bh = condition_type === 'brand_new' ? 100 : Number(battery_health);

    const [result] = await pool.execute(
      `INSERT INTO mobile_ads
        (user_id, brand_id, model_id, brand_name, model, title, description, price, negotiate, condition_type,
         storage_gb, ram_gb, color, battery_health, warranty, imei,
         front_cam_replaced, back_cam_replaced, back_glass_replaced,
         display_replaced, battery_replaced, face_id_working, image_url, ad_status, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', DATE_ADD(NOW(), INTERVAL 30 DAY))`,
      [
        req.user.user_id,
        resolvedBrandId,
        resolvedModelId,
        resolvedBrandName,
        resolvedModelName,
        finalTitle,
        description,
        Number(price),
        negotiate ? 1 : 0,
        condition_type,
        Number(storage_gb),
        ram_gb ? Number(ram_gb) : null,
        color,
        bh,
        warranty,
        cleanImei,
        front_cam_replaced ? 1 : 0,
        back_cam_replaced ? 1 : 0,
        back_glass_replaced ? 1 : 0,
        display_replaced ? 1 : 0,
        battery_replaced ? 1 : 0,
        face_id_working ? 1 : 0,
        image_url,
      ],
    );

    return res.status(201).json({
      ad_id: result.insertId,
      brand_id: resolvedBrandId,
      model_id: resolvedModelId,
      title: finalTitle,
      imei_masked: maskImei(cleanImei),
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res
        .status(409)
        .json({ error: 'An ad with this IMEI already exists' });
    }
    console.error('Create mobile_ad error:', err);
    return res.status(500).json({ error: 'Failed to create ad' });
  }
});

// PUT /api/phones/:id (Edit & Re-Publish ad -> goes back to pending admin approval)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const adId = Number(req.params.id);
    const {
      title,
      description = '',
      price,
      negotiate = false,
      condition_type,
      storage_gb,
      ram_gb = null,
      color,
      battery_health = 100,
      warranty = null,
      front_cam_replaced = false,
      back_cam_replaced = false,
      back_glass_replaced = false,
      display_replaced = false,
      battery_replaced = false,
      face_id_working = true,
      image_url,
    } = req.body;

    if (!price || !condition_type || !storage_gb || !color) {
      return res.status(400).json({ error: 'Missing required phone details' });
    }

    const bh = condition_type === 'brand_new' ? 100 : Number(battery_health);
    const [result] = await pool.execute(
      `UPDATE mobile_ads
       SET title = COALESCE(NULLIF(?, ''), title),
           description = ?,
           price = ?,
           negotiate = ?,
           condition_type = ?,
           storage_gb = ?,
           ram_gb = ?,
           color = ?,
           battery_health = ?,
           warranty = ?,
           front_cam_replaced = ?,
           back_cam_replaced = ?,
           back_glass_replaced = ?,
           display_replaced = ?,
           battery_replaced = ?,
           face_id_working = ?,
           image_url = COALESCE(?, image_url),
           ad_status = 'pending',
           reject_reason = NULL,
           deactive_reason = NULL,
           expires_at = DATE_ADD(NOW(), INTERVAL 30 DAY)
       WHERE ad_id = ? AND user_id = ?`,
      [
        title ? title.trim() : '',
        description,
        Number(price),
        negotiate ? 1 : 0,
        condition_type,
        Number(storage_gb),
        ram_gb ? Number(ram_gb) : null,
        color,
        bh,
        warranty,
        front_cam_replaced ? 1 : 0,
        back_cam_replaced ? 1 : 0,
        back_glass_replaced ? 1 : 0,
        display_replaced ? 1 : 0,
        battery_replaced ? 1 : 0,
        face_id_working ? 1 : 0,
        image_url || null,
        adId,
        req.user.user_id,
      ],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    return res.json({ ad_id: adId, ad_status: 'pending' });
  } catch (err) {
    console.error('Re-publish mobile_ad error:', err);
    return res.status(500).json({ error: 'Failed to re-publish ad' });
  }
});

// PATCH /api/phones/:id/status (active / deactive / deleted with optional deactive_reason)
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const { ad_status, deactive_reason = null } = req.body;
    if (!['active', 'deactive', 'deleted'].includes(ad_status)) {
      return res
        .status(400)
        .json({ error: 'ad_status must be active, deactive, or deleted' });
    }

    const [result] = await pool.execute(
      'UPDATE mobile_ads SET ad_status = ?, deactive_reason = ? WHERE ad_id = ? AND user_id = ?',
      [
        ad_status,
        ad_status === 'deactive' ? deactive_reason : null,
        req.params.id,
        req.user.user_id,
      ],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    return res.json({ ad_id: Number(req.params.id), ad_status, deactive_reason });
  } catch (err) {
    console.error('Update ad status error:', err);
    return res.status(500).json({ error: 'Failed to update ad status' });
  }
});

module.exports = router;
