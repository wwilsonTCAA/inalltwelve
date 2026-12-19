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

-- Which students each teacher sees on /students.php. Set by an admin on /admin/teachers.php. Also created on first use.
CREATE TABLE IF NOT EXISTS teacher_students (
  teacher_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  last_lesson DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (teacher_id, student_id),
  INDEX (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Practice history: about one row per 30 seconds a logged-in student uses the fretboard map (api/practice.php).
-- Read by a student's teacher on /students.php and by the student on /practice.php. Also created on first use.
CREATE TABLE IF NOT EXISTS practice_beats (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  seconds SMALLINT UNSIGNED NOT NULL,
  section VARCHAR(20) NOT NULL DEFAULT '',
  instrument VARCHAR(10) NOT NULL DEFAULT '',
  song VARCHAR(120) NOT NULL DEFAULT '',
  song_key VARCHAR(8) NOT NULL DEFAULT '',
  bpm SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  playing TINYINT(1) NOT NULL DEFAULT 0,
  focus VARCHAR(60) NOT NULL DEFAULT '',
  INDEX (user_id, at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Lessons (app/lessons.php): pages a teacher writes for one student (or a student saves for themselves:
-- teacher_id = student_id), and the practice items the student ticked. lesson_date is the day of the lesson.
-- Created on first use by lessons_table(); listed here for a fresh install.
CREATE TABLE IF NOT EXISTS lessons (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  teacher_id INT UNSIGNED NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  title VARCHAR(120) NOT NULL,
  lesson_date DATE NULL,
  body MEDIUMTEXT NOT NULL,
  status VARCHAR(12) NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL,
  published_at TIMESTAMP NULL,
  seen_at TIMESTAMP NULL,
  INDEX (student_id, status),
  INDEX (teacher_id, student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS lesson_checks (
  lesson_id INT UNSIGNED NOT NULL,
  module_id VARCHAR(16) NOT NULL,
  student_id INT UNSIGNED NOT NULL,
  done_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (lesson_id, module_id),
  INDEX (student_id, done_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- every email the site hands to the mail server (admin/mail.php); also created on first use by mail_log_table()
CREATE TABLE IF NOT EXISTS mail_log (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  kind VARCHAR(30) NOT NULL DEFAULT '', to_addr VARCHAR(255) NOT NULL, subject VARCHAR(255) NOT NULL, ok TINYINT(1) NOT NULL, why VARCHAR(500) NOT NULL DEFAULT '')
  ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- shared play-along timings: where bar 1 of a songbook tune falls in a YouTube recording (api/play-sync.php);
-- also created on first use by play_syncs_table()
CREATE TABLE IF NOT EXISTS play_syncs (song_id VARCHAR(80) NOT NULL, video_id CHAR(11) NOT NULL, map MEDIUMTEXT NOT NULL,
  off_s FLOAT NOT NULL DEFAULT 0, title VARCHAR(160) NOT NULL DEFAULT '', set_by INT UNSIGNED NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, PRIMARY KEY (song_id, video_id))
  ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- recorded takes: a player over the band (api/takes.php, chord-map/record.js); the audio files are in app/takes/.
-- Also created on first use by takes_table().
CREATE TABLE IF NOT EXISTS takes (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NOT NULL, token CHAR(24) NOT NULL,
  song_id VARCHAR(100) NOT NULL DEFAULT '', song_title VARCHAR(160) NOT NULL DEFAULT '', mime VARCHAR(60) NOT NULL, ext VARCHAR(5) NOT NULL,
  bytes INT UNSIGNED NOT NULL DEFAULT 0, secs FLOAT NOT NULL DEFAULT 0, bpm SMALLINT UNSIGNED NOT NULL DEFAULT 0, song_key VARCHAR(12) NOT NULL DEFAULT '',
  lag_ms SMALLINT NOT NULL DEFAULT 0, nudge_ms SMALLINT NOT NULL DEFAULT 0, gain_g FLOAT NOT NULL DEFAULT 1, gain_b FLOAT NOT NULL DEFAULT 0.8,
  shared TINYINT(1) NOT NULL DEFAULT 0, ready TINYINT(1) NOT NULL DEFAULT 0, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id, song_id), UNIQUE (token)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
