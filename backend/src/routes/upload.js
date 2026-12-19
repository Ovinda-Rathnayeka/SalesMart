const express = require('express');
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const s3 = new S3Client({
  region: process.env.AWS_REGION || 'ap-southeast-1',
});

// POST /api/upload/presign
router.post('/presign', requireAuth, async (req, res) => {
  try {
    const { fileName = 'phone.jpg', contentType = 'image/jpeg' } = req.body;
    const bucket = process.env.S3_BUCKET_NAME;
    if (!bucket) {
      return res
        .status(500)
        .json({ error: 'S3_BUCKET_NAME is not configured' });
    }

    const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const key = `phones/${req.user.user_id}/${Date.now()}-${safeName}`;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
    const publicUrl = `https://${bucket}.s3.${
      process.env.AWS_REGION || 'ap-southeast-1'
    }.amazonaws.com/${key}`;

    return res.json({ uploadUrl, publicUrl, key });
  } catch (err) {
    console.error('S3 presign error:', err);
    return res.status(500).json({ error: 'Failed to generate S3 upload URL' });
  }
});

module.exports = router;

