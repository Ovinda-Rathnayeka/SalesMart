const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const seedCatalog = require('./seedCatalog');

async function initDb() {
  const dbName = process.env.DB_NAME || 'salesmart_db';
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    ssl:
      process.env.DB_SSL === 'true'
        ? { rejectUnauthorized: false }
        : undefined,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
    await connection.query(`USE \`${dbName}\``);

    const schemaPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(Boolean);

    for (const stmt of statements) {
      await connection.query(stmt);
    }

    const [userCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME IN ('city', 'province', 'district')`,
      [dbName],
    );
    const existingUserCols = new Set(userCols.map(c => c.COLUMN_NAME));
    if (!existingUserCols.has('province')) {
      await connection.query(
        'ALTER TABLE users ADD COLUMN province VARCHAR(80) NULL AFTER address',
      );
    }
    if (!existingUserCols.has('district')) {
      await connection.query(
        'ALTER TABLE users ADD COLUMN district VARCHAR(80) NULL AFTER province',
      );
    }
    if (!existingUserCols.has('city')) {
      await connection.query(
        'ALTER TABLE users ADD COLUMN city VARCHAR(100) NULL AFTER district',
      );
    }

    const [cols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'mobile_ads'
       AND COLUMN_NAME IN ('brand_id', 'model_id')`,
      [dbName],
    );
    const existingCols = new Set(cols.map(c => c.COLUMN_NAME));
    if (!existingCols.has('brand_id')) {
      await connection.query(
        `ALTER TABLE mobile_ads
         ADD COLUMN brand_id INT UNSIGNED NULL AFTER user_id,
         ADD INDEX idx_mobile_ads_brand (brand_id),
         ADD CONSTRAINT fk_mobile_ads_brand FOREIGN KEY (brand_id) REFERENCES phone_brands(brand_id) ON DELETE SET NULL`,
      );
    }
    if (!existingCols.has('model_id')) {
      await connection.query(
        `ALTER TABLE mobile_ads
         ADD COLUMN model_id INT UNSIGNED NULL AFTER brand_id,
         ADD INDEX idx_mobile_ads_model_id (model_id),
         ADD CONSTRAINT fk_mobile_ads_model FOREIGN KEY (model_id) REFERENCES phone_models(model_id) ON DELETE SET NULL`,
      );
    }

    const [rejectCol] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'mobile_ads' AND COLUMN_NAME = 'reject_reason'`,
      [dbName],
    );
    if (rejectCol.length === 0) {
      await connection.query(
        `ALTER TABLE mobile_ads
         MODIFY COLUMN ad_status ENUM('pending', 'active', 'deactive', 'rejected', 'deleted') NOT NULL DEFAULT 'pending',
         ADD COLUMN reject_reason VARCHAR(500) NULL AFTER ad_status`,
      );
    }

    const [expCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'mobile_ads' AND COLUMN_NAME IN ('expires_at', 'deactive_reason')`,
      [dbName],
    );
    const existingExp = new Set(expCols.map(c => c.COLUMN_NAME));
    if (!existingExp.has('deactive_reason')) {
      await connection.query(
        'ALTER TABLE mobile_ads ADD COLUMN deactive_reason VARCHAR(120) NULL AFTER reject_reason',
      );
    }
    if (!existingExp.has('expires_at')) {
      await connection.query(
        'ALTER TABLE mobile_ads ADD COLUMN expires_at DATETIME NULL AFTER deactive_reason',
      );
    }

    await connection.query(
      'ALTER TABLE mobile_ads MODIFY COLUMN image_url TEXT NULL',
    );

    const [reqCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'buyer_requests' AND COLUMN_NAME = 'reject_reason'`,
      [dbName],
    );
    if (reqCols.length === 0) {
      await connection.query(
        `ALTER TABLE buyer_requests
         MODIFY COLUMN status ENUM('pending', 'open', 'rejected', 'closed') NOT NULL DEFAULT 'pending',
         ADD COLUMN reject_reason VARCHAR(500) NULL AFTER status`,
      );
    }
    const [reqExpCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'buyer_requests' AND COLUMN_NAME = 'expires_at'`,
      [dbName],
    );
    if (reqExpCols.length === 0) {
      await connection.query(
        'ALTER TABLE buyer_requests ADD COLUMN expires_at DATETIME NULL AFTER reject_reason',
      );
    }

    const [convDelCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'conversations' AND COLUMN_NAME = 'deleted_for_buyer'`,
      [dbName],
    );
    if (convDelCols.length === 0) {
      await connection.query(
        `ALTER TABLE conversations
         ADD COLUMN deleted_for_buyer TINYINT(1) NOT NULL DEFAULT 0,
         ADD COLUMN deleted_for_seller TINYINT(1) NOT NULL DEFAULT 0`,
      );
    }

    const [msgDelCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'messages' AND COLUMN_NAME = 'deleted_for_everyone'`,
      [dbName],
    );
    if (msgDelCols.length === 0) {
      await connection.query(
        `ALTER TABLE messages
         ADD COLUMN deleted_for_everyone TINYINT(1) NOT NULL DEFAULT 0,
         ADD COLUMN deleted_for_users TEXT NULL,
         ADD COLUMN reaction VARCHAR(16) NULL`,
      );
    }

    const [msgReadCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'messages' AND COLUMN_NAME = 'is_read'`,
      [dbName],
    );
    if (msgReadCols.length === 0) {
      await connection.query(
        `ALTER TABLE messages
         ADD COLUMN is_delivered TINYINT(1) NOT NULL DEFAULT 0,
         ADD COLUMN is_read TINYINT(1) NOT NULL DEFAULT 0`,
      );
    }

    const [userPushCols] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'push_token'`,
      [dbName],
    );
    if (userPushCols.length === 0) {
      await connection.query(
        `ALTER TABLE users
         ADD COLUMN push_token VARCHAR(255) NULL,
         ADD COLUMN reset_otp VARCHAR(10) NULL,
         ADD COLUMN reset_otp_expires DATETIME NULL`,
      );
    }

    await connection.query(`
      CREATE TABLE IF NOT EXISTS ad_reports (
        report_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        ad_id INT UNSIGNED NOT NULL,
        reporter_id INT UNSIGNED NOT NULL,
        reason VARCHAR(500) NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [[{ cnt }]] = await connection.query(
      'SELECT COUNT(*) AS cnt FROM phone_brands',
    );
    if (cnt === 0) {
      const seeded = await seedCatalog(connection);
      console.log(
        `Seeded phone catalog: ${seeded.brandsCount} brands, ${seeded.modelsCount} models`,
      );
    }

    console.log(`MySQL database "${dbName}" and schema initialized successfully`);
  } finally {
    await connection.end();
  }
}

module.exports = initDb;
