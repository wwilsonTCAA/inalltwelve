-- Run once in phpMyAdmin (Bluehost cPanel > Databases > phpMyAdmin) on the site's database.
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(100) NULL,
  role VARCHAR(16) NOT NULL DEFAULT 'student',   -- 'student' or 'teacher'; admins come from admin_emails in config.local.php
  status VARCHAR(16) NOT NULL DEFAULT 'pending',  -- 'pending', 'approved' or 'declined'; an admin approves new logins
  status_at TIMESTAMP NULL,
  status_by INT UNSIGNED NULL,
  password_hash VARCHAR(255) NOT NULL,
  stripe_customer_id VARCHAR(64) NULL UNIQUE,
  sub_id VARCHAR(64) NULL,
  sub_status VARCHAR(32) NOT NULL DEFAULT 'none',
  sub_period_end INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS password_resets (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at INT UNSIGNED NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS login_attempts (
  ip VARCHAR(45) NOT NULL,
  at INT UNSIGNED NOT NULL,
  INDEX (ip, at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Commands the fretboard map didn't understand. api/voice-miss.php also creates this table on first use.
CREATE TABLE IF NOT EXISTS voice_misses (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  text VARCHAR(300) NOT NULL,
  norm VARCHAR(300) NOT NULL,
  alts TEXT NULL,
  how VARCHAR(8) NOT NULL DEFAULT 'typed',
  kind VARCHAR(8) NOT NULL DEFAULT 'missed',
  did VARCHAR(120) NULL,
  ctx VARCHAR(60) NULL,
  user_id INT UNSIGNED NULL,
  handled TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (norm(100)),
  INDEX (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Chart photos read by api/chart-photo.php (usage only, no images). Also created on first use.
CREATE TABLE IF NOT EXISTS chart_reads (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  model VARCHAR(40) NOT NULL,
  ok TINYINT(1) NOT NULL DEFAULT 1,
  why VARCHAR(255) NULL,
  in_tokens INT UNSIGNED NOT NULL DEFAULT 0,
  out_tokens INT UNSIGNED NOT NULL DEFAULT 0,
  ms INT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id, created_at),
  INDEX (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
