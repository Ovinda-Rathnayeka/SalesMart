-- SalesMart MySQL Database Schema

CREATE TABLE IF NOT EXISTS users (
  user_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  firstname VARCHAR(80) NOT NULL,
  lastname VARCHAR(80) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(25) NOT NULL UNIQUE,
  address TEXT NULL,
  province VARCHAR(80) NULL,
  district VARCHAR(80) NULL,
  city VARCHAR(100) NULL,
  password VARCHAR(255) NOT NULL,
  nic VARCHAR(30) NULL UNIQUE,
  user_type ENUM('admin', 'reseller', 'topseller', 'authorized', 'workers') NOT NULL DEFAULT 'reseller',
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_type_status (user_type, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS phone_brands (
  brand_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 100,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_phone_brands_order (is_popular DESC, sort_order ASC, name ASC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS phone_models (
  model_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  brand_id INT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  released_year SMALLINT UNSIGNED NULL,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_phone_models_brand FOREIGN KEY (brand_id) REFERENCES phone_brands(brand_id) ON DELETE CASCADE,
  UNIQUE KEY uq_brand_model (brand_id, name),
  INDEX idx_phone_models_brand_pop (brand_id, is_popular DESC, released_year DESC, name ASC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS otp_codes (
  otp_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  phone VARCHAR(150) NOT NULL,
  otp_hash VARCHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_otp_phone_created (phone, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mobile_ads (
  ad_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  brand_id INT UNSIGNED NULL,
  model_id INT UNSIGNED NULL,
  brand_name VARCHAR(60) NOT NULL DEFAULT 'Apple',
  model VARCHAR(100) NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT NULL,
  price DECIMAL(10, 2) NOT NULL,
  negotiate BOOLEAN NOT NULL DEFAULT FALSE,
  condition_type ENUM('brand_new', 'second_hand') NOT NULL,
  storage_gb SMALLINT UNSIGNED NOT NULL,
  ram_gb TINYINT UNSIGNED NULL,
  color VARCHAR(60) NOT NULL,
  battery_health TINYINT UNSIGNED NOT NULL DEFAULT 100,
  warranty VARCHAR(100) NULL,
  view_count INT UNSIGNED NOT NULL DEFAULT 0,
  imei VARCHAR(15) NOT NULL UNIQUE,
  front_cam_replaced BOOLEAN NOT NULL DEFAULT FALSE,
  back_cam_replaced BOOLEAN NOT NULL DEFAULT FALSE,
  back_glass_replaced BOOLEAN NOT NULL DEFAULT FALSE,
  display_replaced BOOLEAN NOT NULL DEFAULT FALSE,
  battery_replaced BOOLEAN NOT NULL DEFAULT FALSE,
  face_id_working BOOLEAN NOT NULL DEFAULT TRUE,
  image_url VARCHAR(500) NULL,
  ad_status ENUM('pending', 'active', 'deactive', 'rejected', 'deleted') NOT NULL DEFAULT 'pending',
  reject_reason VARCHAR(500) NULL,
  deactive_reason VARCHAR(120) NULL,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_mobile_ads_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_mobile_ads_brand FOREIGN KEY (brand_id) REFERENCES phone_brands(brand_id) ON DELETE SET NULL,
  CONSTRAINT fk_mobile_ads_model FOREIGN KEY (model_id) REFERENCES phone_models(model_id) ON DELETE SET NULL,
  INDEX idx_mobile_ads_status_cond (ad_status, condition_type),
  INDEX idx_mobile_ads_price (price),
  INDEX idx_mobile_ads_brand (brand_id),
  INDEX idx_mobile_ads_model_id (model_id),
  INDEX idx_mobile_ads_model (model)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS auctions (
  auction_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ad_id INT UNSIGNED NULL,
  seller_id INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  condition_type ENUM('brand_new', 'second_hand') NOT NULL,
  storage VARCHAR(30) NOT NULL,
  color_finish VARCHAR(60) NOT NULL,
  battery_health TINYINT UNSIGNED NOT NULL DEFAULT 100,
  imei_masked VARCHAR(20) NOT NULL,
  image_url VARCHAR(500) NULL,
  starting_bid DECIMAL(10, 2) NOT NULL,
  current_bid DECIMAL(10, 2) NOT NULL,
  ends_at DATETIME NOT NULL,
  status ENUM('live', 'ended', 'cancelled') NOT NULL DEFAULT 'live',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_auctions_seller FOREIGN KEY (seller_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_auctions_status (status, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bids (
  bid_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  auction_id INT UNSIGNED NOT NULL,
  bidder_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bids_auction FOREIGN KEY (auction_id) REFERENCES auctions(auction_id) ON DELETE CASCADE,
  CONSTRAINT fk_bids_bidder FOREIGN KEY (bidder_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_bids_auction_amount (auction_id, amount DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS buyer_requests (
  request_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  buyer_id INT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  category ENUM('phone', 'part') NOT NULL DEFAULT 'phone',
  budget DECIMAL(10, 2) NOT NULL,
  condition_pref VARCHAR(120) NULL,
  location VARCHAR(120) NULL,
  notes TEXT NULL,
  status ENUM('pending', 'open', 'rejected', 'closed') NOT NULL DEFAULT 'pending',
  reject_reason VARCHAR(500) NULL,
  expires_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_requests_buyer FOREIGN KEY (buyer_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_requests_cat_status (category, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversations (
  conversation_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  buyer_id INT UNSIGNED NOT NULL,
  seller_id INT UNSIGNED NOT NULL,
  context_title VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_conv_buyer FOREIGN KEY (buyer_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_conv_seller FOREIGN KEY (seller_id) REFERENCES users(user_id) ON DELETE CASCADE,
  UNIQUE KEY uq_conv_pair (buyer_id, seller_id, context_title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS messages (
  message_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT UNSIGNED NOT NULL,
  sender_id INT UNSIGNED NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_msg_conv FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  CONSTRAINT fk_msg_sender FOREIGN KEY (sender_id) REFERENCES users(user_id) ON DELETE CASCADE,
  INDEX idx_msg_conv_created (conversation_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

