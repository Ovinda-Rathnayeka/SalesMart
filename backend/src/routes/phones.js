const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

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

// GET /api/phones (Public C2C mobile_ads feed with filters)
router.get('/', async (req, res) => {
  try {
    const {
      condition,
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
    if (series) {
      where.push('m.model LIKE ?');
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
      `SELECT m.*, u.username AS seller_name, u.phone AS seller_phone, u.user_type AS seller_type
       FROM mobile_ads m
       JOIN users u ON u.user_id = m.user_id
       WHERE ${where.join(' AND ')}
       ORDER BY ${orderBy}`,
      params,
    );

    return res.json({ phones: rows.map(formatAd) });
  } catch (err) {
    console.error('List mobile_ads error:', err);
    return res.status(500).json({ error: 'Failed to load mobile ads' });
  }
});

// GET /api/phones/my-ads (Seller's active, deactive, deleted ads)
router.get('/my-ads', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT * FROM mobile_ads WHERE user_id = ? ORDER BY created_at DESC`,
      [req.user.user_id],
    );
    return res.json({ ads: rows.map(formatAd) });
  } catch (err) {
    console.error('My ads error:', err);
    return res.status(500).json({ error: 'Failed to fetch your ads' });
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
      `SELECT m.*, u.username AS seller_name, u.phone AS seller_phone, u.user_type AS seller_type
       FROM mobile_ads m
       JOIN users u ON u.user_id = m.user_id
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
    if (!model || !condition_type || !storage_gb || !color || !price) {
      return res.status(400).json({ error: 'Missing required phone details' });
    }

    const finalTitle =
      title && title.trim()
        ? title.trim()
        : `${model} ${storage_gb}GB (${
            condition_type === 'brand_new' ? 'Brand New' : 'Used'
          })`;
    const bh = condition_type === 'brand_new' ? 100 : Number(battery_health);

    const [result] = await pool.execute(
      `INSERT INTO mobile_ads
        (user_id, brand_name, model, title, description, price, negotiate, condition_type,
         storage_gb, ram_gb, color, battery_health, warranty, imei,
         front_cam_replaced, back_cam_replaced, back_glass_replaced,
         display_replaced, battery_replaced, face_id_working, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.user_id,
        brand_name,
        model,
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

// PATCH /api/phones/:id/status (active / deactive / deleted)
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const { ad_status } = req.body;
    if (!['active', 'deactive', 'deleted'].includes(ad_status)) {
      return res
        .status(400)
        .json({ error: 'ad_status must be active, deactive, or deleted' });
    }

    const [result] = await pool.execute(
      'UPDATE mobile_ads SET ad_status = ? WHERE ad_id = ? AND user_id = ?',
      [ad_status, req.params.id, req.user.user_id],
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Ad not found' });
    }
    return res.json({ ad_id: Number(req.params.id), ad_status });
  } catch (err) {
    console.error('Update ad status error:', err);
    return res.status(500).json({ error: 'Failed to update ad status' });
  }
});

module.exports = router;
