<?php
require_once __DIR__ . '/config.php';

ini_set('session.use_strict_mode', '1');
session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Lax']);
session_name('iat_session');
session_start();

function db(): PDO {
  static $pdo = null;
  if (!$pdo) {
    $pdo = new PDO('mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4', DB_USER, DB_PASS,
      [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  }
  return $pdo;
}

function h($s): string { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

function redirect(string $path): never { header('Location: ' . $path); exit; }

/* ---------- CSRF ---------- */
function csrf_token(): string {
  if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
  return $_SESSION['csrf'];
}
function csrf_field(): string { return '<input type="hidden" name="csrf" value="' . h(csrf_token()) . '">'; }
function csrf_check(): void {
  if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !hash_equals(csrf_token(), $_POST['csrf'] ?? '')) {
    http_response_code(400); exit('Your session expired. Go back, refresh the page and try again.');
  }
}

/* ---------- users ---------- */
// The person who is really logged in.
function real_user(bool $fresh = false): ?array {
  static $u = false;
  if ($u !== false && !$fresh) return $u;
  $u = null;
  if (!empty($_SESSION['uid'])) {
    account_columns();
    $st = db()->prepare('SELECT * FROM users WHERE id = ?');
    $st->execute([$_SESSION['uid']]);
    $u = $st->fetch() ?: null;
  }
  return $u;
}
// The account whose pages are shown. Normally the logged-in person; while an admin uses "View as" (view-as.php),
// the teacher or student they are looking as. Viewing as is read-only: see the POST guard at the end of this file.
function current_user(bool $fresh = false): ?array {
  return viewing_as($fresh) ?? real_user($fresh);
}
// The teacher or student an admin is viewing as, or null.
function viewing_as(bool $fresh = false): ?array {
  static $v = false;
  if ($v !== false && !$fresh) return $v;
  $v = null;
  if (empty($_SESSION['view_uid'])) return null;
  if (!is_admin(real_user($fresh))) { unset($_SESSION['view_uid']); return null; }
  $st = db()->prepare('SELECT * FROM users WHERE id = ?');
  $st->execute([(int)$_SESSION['view_uid']]);
  $v = $st->fetch() ?: null;
  if (!$v || is_admin($v)) { unset($_SESSION['view_uid']); $v = null; }
  return $v;
}
// The strip shown at the top of every page while an admin is viewing as someone.
function view_bar(): string {
  $v = viewing_as();
  if (!$v) return '';
  if (is_test_account($v)) {
    return '<div class="workbar" style="position:sticky;top:0;z-index:9999;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center;padding:7px 14px;background:var(--second,#2E6B5A);color:#fff;font:600 14px/1.3 var(--f-body,system-ui,sans-serif)">'
      . '<span>Working as the ' . h(strtolower(TEST_ROLES[$v['role']] ?? 'test account')) . '. What you do here is saved to this test account.</span>'
      . '<style>.workbar .workas button{appearance:none;border:1px solid rgba(255,255,255,.7);background:none;color:inherit;border-radius:8px;padding:3px 12px;font:inherit;cursor:pointer}.workbar .workas button[aria-pressed="true"]{background:#fff;color:#1f4a3e}</style>'
      . work_as_switch((string)($_SERVER['REQUEST_URI'] ?? '/admin/')) . '</div>';
  }
  return '<div style="position:sticky;top:0;z-index:9999;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center;padding:7px 14px;background:var(--accent,#7a3b1d);color:var(--on-accent,#fff);font:600 14px/1.3 var(--f-body,system-ui,sans-serif)">'
    . '<span>Viewing as ' . h($v['display_name'] ?: $v['email']) . ' (' . h(strtolower(role_label($v))) . '). Read-only: nothing you do here is saved.</span>'
    . '<form method="post" action="/view-as.php" style="margin:0">' . csrf_field() . '<input type="hidden" name="stop" value="1">'
    . '<button style="appearance:none;border:1px solid currentColor;background:none;color:inherit;border-radius:8px;padding:3px 12px;font:inherit;cursor:pointer">Back to admin</button></form></div>';
}

/* ---------- teacher and student logins, approved by an admin (docs/INSTRUCTOR-PLAN.md) ---------- */
// Adds the role and approval columns to users the first time they're needed, so there is nothing to run by hand.
// Accounts that existed before this change are kept approved (as students), so nobody is locked out;
// admins can decline them on /admin/accounts.php. The same columns are in app/schema.sql.
function account_columns(): void {
  static $done = false;
  if ($done) return;
  $done = true;
  $has = db()->query("SHOW COLUMNS FROM users LIKE 'status'")->fetch();
  if (!$has) try {
    db()->exec("ALTER TABLE users
      ADD COLUMN display_name VARCHAR(100) NULL AFTER email,
      ADD COLUMN role VARCHAR(16) NOT NULL DEFAULT 'student' AFTER display_name,
      ADD COLUMN status VARCHAR(16) NOT NULL DEFAULT 'pending' AFTER role,
      ADD COLUMN status_at TIMESTAMP NULL AFTER status,
      ADD COLUMN status_by INT UNSIGNED NULL AFTER status_at");
    db()->exec("UPDATE users SET status = 'approved', status_at = NOW()");
  } catch (Throwable $e) {
    // e.g. the database user may not ALTER tables: run the ALTER above in phpMyAdmin instead.
    // Until then, existing accounts keep working (see is_approved) and sign-ups fail with an error.
    error_log('account_columns: ' . $e->getMessage());
  }
  // profile picture shown in the account menu (settings.php, api/avatar.php): a small square JPEG, PNG or WebP
  if (!db()->query("SHOW COLUMNS FROM users LIKE 'avatar'")->fetch()) try {
    db()->exec("ALTER TABLE users ADD COLUMN avatar MEDIUMBLOB NULL, ADD COLUMN avatar_at INT UNSIGNED NULL");
  } catch (Throwable $e) { error_log('account_columns avatar: ' . $e->getMessage()); }
  // admin test accounts (test_account() below)
  if (!db()->query("SHOW COLUMNS FROM users LIKE 'is_test'")->fetch()) try {
    db()->exec("ALTER TABLE users ADD COLUMN is_test TINYINT(1) NOT NULL DEFAULT 0 AFTER status_by");
  } catch (Throwable $e) { error_log('account_columns is_test: ' . $e->getMessage()); }
}

/* ---------- admin test accounts: "Work as" a test teacher or test student ---------- */
// Two accounts that belong to the site's admins, made on first use: a test teacher and a test student, linked to each
// other. They can't be logged into (random password, an address that can't receive mail). An admin switches to one from
// the "Work as" switch (fretboard map Settings, the Admin page, or the bar at the top) and, unlike View as, can save:
// write lessons as the teacher, open them and tick practice as the student. See view-as.php.
const TEST_ROLES = ['teacher' => 'Test teacher', 'student' => 'Test student'];
function is_test_account(?array $u): bool { return $u && !empty($u['is_test']); }
function test_account(string $role): ?array {
  if (!isset(TEST_ROLES[$role])) return null;
  account_columns();
  $find = db()->prepare('SELECT * FROM users WHERE is_test = 1 AND role = ? ORDER BY id LIMIT 1');
  $find->execute([$role]);
  $u = $find->fetch();
  if (!$u) {
    db()->prepare("INSERT INTO users (email, display_name, role, status, status_at, is_test, password_hash) VALUES (?, ?, ?, 'approved', NOW(), 1, ?)")
      ->execute(['admin-test-' . $role . '@inalltwelve.invalid', TEST_ROLES[$role] . ' (admin)', $role, password_hash(bin2hex(random_bytes(24)), PASSWORD_DEFAULT)]);
    $find->execute([$role]);
    $u = $find->fetch();
  }
  if ($u) {
    // keep the two linked, so the test teacher always has the test student
    $other = db()->prepare('SELECT id FROM users WHERE is_test = 1 AND role = ? ORDER BY id LIMIT 1');
    $other->execute([$role === 'teacher' ? 'student' : 'teacher']);
    if ($oid = $other->fetchColumn()) {
      teacher_students_table();
      db()->prepare('INSERT IGNORE INTO teacher_students (teacher_id, student_id) VALUES (?, ?)')
        ->execute($role === 'teacher' ? [$u['id'], $oid] : [$oid, $u['id']]);
    }
  }
  return $u ?: null;
}
// The Me / Test teacher / Test student switch for admins. $back: where "Me (admin)" returns to.
function work_as_switch(string $back = '/admin/'): string {
  if (!is_admin(real_user())) return '';
  $v = viewing_as();
  $now = is_test_account($v) ? $v['role'] : ($v ? '' : 'me');
  $b = fn($val, $label) => '<button name="as" value="' . $val . '" aria-pressed="' . ($now === $val ? 'true' : 'false') . '">' . $label . '</button>';
  return '<form method="post" action="/view-as.php" class="workas" style="display:inline-flex;flex-wrap:wrap;gap:4px;margin:0">' . csrf_field()
    . '<input type="hidden" name="back" value="' . h($back) . '">'
    . $b('me', 'Me (admin)') . $b('teacher', 'Test teacher') . $b('student', 'Test student') . '</form>';
}
const ROLES = ['student' => 'Student', 'teacher' => 'Teacher'];
function role_label(?array $u): string {
  if (is_admin($u)) return 'Admin';
  return ROLES[$u['role'] ?? ''] ?? 'Student';
}
// Admins are always approved; everyone else waits for an admin.
function is_approved(?array $u): bool {
  // a row without a status column predates logins with approval, and those accounts were all approved
  return $u && (is_admin($u) || !array_key_exists('status', $u) || $u['status'] === 'approved');
}
// Who may open the fretboard map and the other tools. Before payments are on: any approved login.
// Once Stripe is set up, students also need an active membership; teachers and admins don't (teachers are free).
function can_use_tools(?array $u): bool {
  if (CHORD_MAP_FREE) return true;
  if (!is_approved($u)) return false;
  if (!STRIPE_READY || is_admin($u) || ($u['role'] ?? '') === 'teacher') return true;
  return is_member($u);
}
function send_mail(string $to, string $subject, string $body, string $reply_to = '', string $kind = ''): bool {
  $headers = 'From: ' . SITE_NAME . ' <' . MAIL_FROM . '>' . ($reply_to ? "\r\nReply-To: " . $reply_to : '')
    . "\r\nContent-Type: text/plain; charset=UTF-8";
  $subj = mb_encode_mimeheader($subject, 'UTF-8');
  // -f sets the envelope sender to our own address, so receiving servers (and the support@ forwarder) see mail from
  // inalltwelve.com rather than the hosting account's internal name; without it Gmail can quietly drop the message
  $ok = @mail($to, $subj, $body, $headers, '-f' . MAIL_FROM);
  $why = $ok ? '' : (string)(error_get_last()['message'] ?? 'mail() returned false');
  try { mail_log($to, $subject, $ok, $why, $kind); } catch (Throwable $e) {}
  return $ok;
}
/* every email the site hands to the mail server, so admins can see what went out (admin/mail.php); kept 90 days */
function mail_log_table(): void {
  static $done = false;
  if ($done) return;
  db()->exec("CREATE TABLE IF NOT EXISTS mail_log (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    kind VARCHAR(30) NOT NULL DEFAULT '', to_addr VARCHAR(255) NOT NULL, subject VARCHAR(255) NOT NULL, ok TINYINT(1) NOT NULL, why VARCHAR(500) NOT NULL DEFAULT '')
    ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $done = true;
}
function mail_log(string $to, string $subject, bool $ok, string $why, string $kind): void {
  mail_log_table();
  db()->prepare('INSERT INTO mail_log (kind, to_addr, subject, ok, why) VALUES (?, ?, ?, ?, ?)')
    ->execute([$kind, mb_substr($to, 0, 255), mb_substr($subject, 0, 255), $ok ? 1 : 0, mb_substr($why, 0, 500)]);
  db()->exec('DELETE FROM mail_log WHERE created_at < NOW() - INTERVAL 90 DAY');
}
function log_in(int $uid): void { session_regenerate_id(true); $_SESSION['uid'] = $uid; }
function require_login(): array {
  $u = current_user();
  if (!$u) redirect('/login.php?next=' . urlencode($_SERVER['REQUEST_URI']));
  return $u;
}
function is_member(?array $u): bool {
  return $u && in_array($u['sub_status'], ['active', 'trialing'], true);
}
function safe_next(?string $n): string {
  return ($n && str_starts_with($n, '/') && !str_starts_with($n, '//')) ? $n : '/account.php';
}

/* ---------- admins: emails listed in config.local.php under 'admin_emails' ---------- */
function is_admin(?array $u): bool {
  return $u && in_array(strtolower($u['email']), array_map('strtolower', ADMIN_EMAILS), true);
}
function require_admin(): array {
  $u = require_login();
  if (!is_admin($u)) { http_response_code(403); page_top('Not allowed'); echo '<h1>Not allowed</h1><p class="muted">This page is for site admins.</p>'; page_bottom(); exit; }
  return $u;
}

/* ---------- teachers and their students (admin/teachers.php, students.php) ---------- */
// For now an admin links students to teachers by hand. Later: a join code the teacher makes (Will's idea, Dec 18).
function teacher_students_table(): void {
  static $done = false;
  if ($done) return;
  $done = true;
  // created on first use; the same statement is in app/schema.sql
  db()->exec("CREATE TABLE IF NOT EXISTS teacher_students (
    teacher_id INT UNSIGNED NOT NULL,
    student_id INT UNSIGNED NOT NULL,
    last_lesson DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (teacher_id, student_id),
    INDEX (student_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
// A teacher's students, by name, with the date of their last lesson.
function students_of(int $teacher_id): array {
  teacher_students_table();
  $st = db()->prepare('SELECT u.id, u.email, u.display_name, u.status, ts.last_lesson FROM teacher_students ts JOIN users u ON u.id = ts.student_id
    WHERE ts.teacher_id = ? ORDER BY COALESCE(u.display_name, u.email)');
  $st->execute([$teacher_id]);
  return $st->fetchAll();
}
// Whether this teacher may see this student's practice. Admins may see every student.
function is_my_student(array $teacher, int $student_id): bool {
  if (is_admin($teacher)) return true;
  teacher_students_table();
  $st = db()->prepare('SELECT 1 FROM teacher_students WHERE teacher_id = ? AND student_id = ?');
  $st->execute([(int)$teacher['id'], $student_id]);
  return (bool)$st->fetchColumn();
}

/* ---------- practice history (api/practice.php writes it, students.php and practice.php read it) ---------- */
// One row per ~30 seconds of real use of the fretboard map by a logged-in student. Kept 13 months.
function practice_table(): void {
  static $done = false;
  if ($done) return;
  $done = true;
  // created on first use; the same statement is in app/schema.sql
  db()->exec("CREATE TABLE IF NOT EXISTS practice_beats (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

/* ---------- shared play-along timings (api/play-sync.php) ---------- */
// Where bar 1 of a songbook tune falls in a YouTube recording, set once by a teacher or admin and used by everyone.
function play_syncs_table(): void {
  static $done = false;
  if ($done) return;
  $done = true;
  // created on first use; the same statement is in app/schema.sql
  db()->exec("CREATE TABLE IF NOT EXISTS play_syncs (
    song_id VARCHAR(80) NOT NULL,
    video_id CHAR(11) NOT NULL,
    map MEDIUMTEXT NOT NULL,
    off_s FLOAT NOT NULL DEFAULT 0,
    title VARCHAR(160) NOT NULL DEFAULT '',
    set_by INT UNSIGNED NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (song_id, video_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

/* ---------- recorded takes (api/takes.php, chord-map/record.js, docs/RECORDING-PLAN.md) ---------- */
// One row per take; the audio file is app/takes/<token>.<ext> (app/ is closed to the web by app/.htaccess, so a take
// is only ever served by api/takes.php after the access check in take_can_hear()).
function takes_table(): void {
  static $done = false;
  if ($done) return;
  $done = true;
  // created on first use; the same statement is in app/schema.sql
  db()->exec("CREATE TABLE IF NOT EXISTS takes (id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY, user_id INT UNSIGNED NOT NULL, token CHAR(24) NOT NULL,
    song_id VARCHAR(100) NOT NULL DEFAULT '', song_title VARCHAR(160) NOT NULL DEFAULT '', mime VARCHAR(60) NOT NULL, ext VARCHAR(5) NOT NULL,
    bytes INT UNSIGNED NOT NULL DEFAULT 0, secs FLOAT NOT NULL DEFAULT 0, bpm SMALLINT UNSIGNED NOT NULL DEFAULT 0, song_key VARCHAR(12) NOT NULL DEFAULT '',
    lag_ms SMALLINT NOT NULL DEFAULT 0, nudge_ms SMALLINT NOT NULL DEFAULT 0, gain_g FLOAT NOT NULL DEFAULT 1, gain_b FLOAT NOT NULL DEFAULT 0.8,
    shared TINYINT(1) NOT NULL DEFAULT 0, ready TINYINT(1) NOT NULL DEFAULT 0, created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (user_id, song_id), UNIQUE (token)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function takes_dir(): string {
  $d = __DIR__ . '/takes';
  if (!is_dir($d)) { @mkdir($d, 0750, true); @file_put_contents($d . '/.htaccess', "Require all denied\n"); }
  return $d;
}
function take_path(array $t): string { return takes_dir() . '/' . $t['token'] . '.' . $t['ext']; }
// Whether this account may record. Admins first (RECORD_FOR in app/config.php); an admin working as a test account
// records as that account, so the teacher/student sharing can be tried.
function can_record(): bool {
  if (RECORD_FOR === 'off') return false;
  $real = real_user();
  if (!$real) return false;
  $v = viewing_as();
  if ($v && !is_test_account($v)) return false;          // never in someone else's name
  if (is_admin($real)) return true;
  return RECORD_FOR === 'everyone' && is_approved(current_user());
}
// Who may hear a take: its owner, and a teacher the owner is linked to once the owner shares it.
// Site admins get no special access (Will, Dec 19: "I would never want to listen to anybody's recordings").
function take_can_hear(array $t): bool {
  $v = viewing_as();
  if ($v && !is_test_account($v)) return false;          // "View as" a real person never plays their takes
  $u = current_user();
  if (!$u) return false;
  if ((int)$t['user_id'] === (int)$u['id']) return true;
  if (!$t['shared']) return false;
  teacher_students_table();
  $st = db()->prepare('SELECT 1 FROM teacher_students WHERE teacher_id = ? AND student_id = ?');
  $st->execute([(int)$u['id'], (int)$t['user_id']]);
  return (bool)$st->fetchColumn();
}
// True while an admin uses "View as" on a real (not test) account: takes stay out of sight then.
function viewing_as_real(): bool { $v = viewing_as(); return $v && !is_test_account($v); }
// The teachers a student is linked to (for "Share with my teacher").
function teachers_of(int $student_id): array {
  teacher_students_table();
  $st = db()->prepare('SELECT u.id, COALESCE(u.display_name, u.email) name FROM teacher_students ts JOIN users u ON u.id = ts.teacher_id WHERE ts.student_id = ?');
  $st->execute([$student_id]);
  return $st->fetchAll();
}
// A teacher's view: the takes a student has shared.
function shared_takes_of(int $student_id): array {
  takes_table();
  $st = db()->prepare('SELECT id, song_title, secs, bpm, song_key, lag_ms, nudge_ms, gain_g, gain_b, created_at FROM takes WHERE user_id = ? AND shared = 1 AND ready = 1 ORDER BY id DESC LIMIT 100');
  $st->execute([$student_id]);
  return $st->fetchAll();
}

/* ---------- missed voice and typed commands (api/voice-miss.php, admin/voice.php) ---------- */
function voice_misses_table(): void {
  static $done = false;
  if ($done) return;
  // created on first use, so there is nothing to run by hand; the same statement is in app/schema.sql
  db()->exec("CREATE TABLE IF NOT EXISTS voice_misses (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  $done = true;
}

/* ---------- chart photos read by api/chart-photo.php: one line per read, no images ---------- */
function chart_reads_table(): void {
  static $done = false;
  if ($done) return;
  db()->exec("CREATE TABLE IF NOT EXISTS chart_reads (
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
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  // first version had a 40-character reason column; error details need more
  $len = (int)db()->query("SELECT CHARACTER_MAXIMUM_LENGTH FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'chart_reads' AND COLUMN_NAME = 'why'")->fetchColumn();
  if ($len && $len < 255) db()->exec('ALTER TABLE chart_reads MODIFY why VARCHAR(255) NULL');
  $done = true;
}

/* ---------- throttling: at most 8 failed logins per IP per 15 minutes ---------- */
function too_many_attempts(): bool {
  $st = db()->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ? AND at > ?');
  $st->execute([$_SERVER['REMOTE_ADDR'] ?? '', time() - 900]);
  return $st->fetchColumn() >= 8;
}
function record_failed_attempt(): void {
  db()->prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)')->execute([$_SERVER['REMOTE_ADDR'] ?? '', time()]);
  db()->prepare('DELETE FROM login_attempts WHERE at < ?')->execute([time() - 86400]);
}

/* ---------- contact form: at most 5 messages per IP per hour; rows older than a day are dropped ---------- */
function contact_sends_table(): void {
  db()->exec("CREATE TABLE IF NOT EXISTS contact_sends (ip VARCHAR(45) NOT NULL, at INT UNSIGNED NOT NULL, INDEX (ip, at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function contact_too_many(): bool {
  contact_sends_table();
  $st = db()->prepare('SELECT COUNT(*) FROM contact_sends WHERE ip = ? AND at > ?');
  $st->execute([$_SERVER['REMOTE_ADDR'] ?? '', time() - 3600]);
  return $st->fetchColumn() >= 5;
}
function contact_record_send(): void {
  contact_sends_table();
  db()->prepare('INSERT INTO contact_sends (ip, at) VALUES (?, ?)')->execute([$_SERVER['REMOTE_ADDR'] ?? '', time()]);
  db()->prepare('DELETE FROM contact_sends WHERE at < ?')->execute([time() - 86400]);
}

/* ---------- Stripe (plain HTTPS, no libraries needed) ---------- */
function stripe(string $method, string $path, array $params = []): array {
  $ch = curl_init('https://api.stripe.com/v1/' . $path . ($method === 'GET' && $params ? '?' . http_build_query($params) : ''));
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_USERPWD => STRIPE_SECRET_KEY . ':',
    CURLOPT_CUSTOMREQUEST => $method,
    CURLOPT_TIMEOUT => 30,
  ]);
  if ($method !== 'GET') curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($params));
  $body = curl_exec($ch);
  $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  $data = json_decode((string)$body, true) ?: [];
  if ($code >= 400 || !$data) {
    error_log('Stripe error ' . $code . ': ' . $body);
    throw new RuntimeException('Payment service error');
  }
  return $data;
}
function stripe_customer_for(array $u): string {
  if ($u['stripe_customer_id']) return $u['stripe_customer_id'];
  $c = stripe('POST', 'customers', ['email' => $u['email'], 'metadata' => ['user_id' => $u['id']]]);
  db()->prepare('UPDATE users SET stripe_customer_id = ? WHERE id = ?')->execute([$c['id'], $u['id']]);
  return $c['id'];
}
// The Stripe price for a plan ('monthly' or 'yearly'); falls back to the other plan if one isn't set up.
function stripe_price_for(string $plan): string {
  $yearly = STRIPE_PRICE_YEARLY;
  if (str_starts_with(STRIPE_PRICE_FOUNDING, 'price_') && FOUNDING_UNTIL !== '' && date('Y-m-d') <= FOUNDING_UNTIL) $yearly = STRIPE_PRICE_FOUNDING;
  $want = $plan === 'monthly' ? STRIPE_PRICE_MONTHLY : $yearly;
  $other = $plan === 'monthly' ? $yearly : STRIPE_PRICE_MONTHLY;
  return str_starts_with($want, 'price_') ? $want : $other;
}
function has_both_plans(): bool {
  return str_starts_with(STRIPE_PRICE_MONTHLY, 'price_') && str_starts_with(STRIPE_PRICE_YEARLY, 'price_');
}
// Students linked to a teacher get a free trial the first time they subscribe.
function trial_days_for(array $u): int {
  if (TRIAL_DAYS_WITH_TEACHER < 1 || !empty($u['sub_id'])) return 0;
  teacher_students_table();
  $st = db()->prepare('SELECT 1 FROM teacher_students WHERE student_id = ? LIMIT 1');
  $st->execute([(int)$u['id']]);
  return $st->fetchColumn() ? TRIAL_DAYS_WITH_TEACHER : 0;
}
function apply_subscription(array $sub): void {
  $end = $sub['current_period_end'] ?? ($sub['items']['data'][0]['current_period_end'] ?? null);
  db()->prepare('UPDATE users SET sub_id = ?, sub_status = ?, sub_period_end = ? WHERE stripe_customer_id = ?')
    ->execute([$sub['id'], $sub['status'], $end, $sub['customer']]);
}

/* ---------- the account menu at the top right of every page (assets/account-menu.js) ---------- */
// What the menu shows: the person who is really logged in (name, picture, role), and for admins which account they
// are using right now (themselves, the test teacher or the test student, or a real person read-only). api/me.php sends
// the same thing to the static homepage and the fretboard map.
function avatar_url(?array $u): string {
  return ($u && !empty($u['avatar_at'])) ? '/api/avatar.php?v=' . (int)$u['avatar_at'] : '';
}
function initials_of(array $u): string {
  $n = trim((string)($u['display_name'] ?: strtok((string)$u['email'], '@')));
  $parts = preg_split('/[\s._-]+/u', $n, -1, PREG_SPLIT_NO_EMPTY) ?: ['?'];
  $i = mb_substr($parts[0], 0, 1) . (count($parts) > 1 ? mb_substr(end($parts), 0, 1) : '');
  return mb_strtoupper($i);
}
function menu_info(): array {
  $me = real_user();
  if (!$me) return ['in' => false];
  $v = viewing_as();
  $acting = !$v ? 'me' : (is_test_account($v) ? $v['role'] : 'view');
  $using = $v ? ($v['display_name'] ?: $v['email']) : '';
  return [
    'in' => true,
    'name' => $me['display_name'] ?: strtok((string)$me['email'], '@'),
    'email' => $me['email'],
    'initials' => initials_of($me),
    'avatar' => avatar_url($me),
    'role' => role_label($me),                    // Admin, Teacher or Student: who you are
    'using_role' => $v ? role_label($v) : role_label($me),   // whose site you see right now
    'acting' => $acting,                          // me, teacher, student (admin test accounts) or view (read-only)
    'using' => $using,
    'real_admin' => is_admin($me),
    'pending' => !is_approved($me),
    'teacher_tools' => $v ? ($v['role'] ?? '') === 'teacher' : (is_admin($me) || ($me['role'] ?? '') === 'teacher'),
    'student_tools' => !is_admin($v ?: $me) && (($v ?: $me)['role'] ?? '') === 'student',
    'billing' => STRIPE_READY ? 'on' : 'beta',
    'csrf' => csrf_token(),
  ];
}
function menu_json(): string {
  return json_encode(menu_info(), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE);
}

/* ---------- page layout ---------- */
function page_top(string $title): void {
  $u = current_user();
  $theme = (($_COOKIE['iat_theme'] ?? '') === 'dark') ? 'dark' : 'light';
  echo '<!doctype html><html lang="en" data-theme="' . $theme . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    . '<title>' . h($title) . ' · ' . SITE_NAME . '</title>'
    . '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    . '<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">'
    . '<link rel="icon" href="/favicon.svg?v=6" type="image/svg+xml"><link rel="icon" href="/favicon-32.png?v=6" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=6"><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#F5F5F7"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="In All 12"><meta name="apple-mobile-web-app-status-bar-style" content="default"><link rel="stylesheet" href="/assets/tokens.css?v=20261219r"><script src="/assets/theme.js?v=3"></script><script src="/assets/analytics.js?v=3"></script><script src="/assets/install.js?v=1"></script>'
    . (real_user() ? '<script>window.IA12_ME=' . menu_json() . '</script><script src="/assets/account-menu.js?v=1" defer></script>' : '')
    . '<link rel="stylesheet" href="/assets/site.css?v=20261218j"></head><body>' . view_bar() . '<div class="wrap">'
    . '<nav><a class="brand" href="/"><i>12</i>In All Twelve</a><div class="navlinks">'
    . '<a href="/chord-map/">Fretboard map</a>' . (is_admin(real_user()) ? '<a href="/admin/">Admin</a>' : '') . '<button type="button" class="link" data-theme-toggle>Light mode</button>'
    . (real_user() ? '<div data-account-menu><a href="/account.php">Account</a></div>'
          : '<a href="/login.php">Log in</a><a class="btn sm" href="/signup.php">Join</a>')
    . '</div></nav><main class="narrow">';
}
function page_bottom(): void {
  echo '</main><footer><span>© ' . date('Y') . ' In All Twelve · <a href="/contact.php">Contact</a> · <a href="/privacy.php">Privacy</a></span></footer></div></body></html>';
}
function notice(?string $msg, string $kind = 'err'): string {
  return $msg ? '<p class="notice ' . $kind . '">' . h($msg) . '</p>' : '';
}

/* ---------- viewing as is read-only ---------- */
// While an admin views the site as a teacher or student, refuse every form and API post except stopping and logging out,
// so nothing is changed or recorded in that person's name (billing, practice notes, voice misses, chart photos).
// Working as an admin test account (test_account()) is the exception: those saves are the point.
if (!empty($_SESSION['view_uid']) && ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST'
    && !in_array($_SERVER['SCRIPT_NAME'] ?? '', ['/view-as.php', '/logout.php', '/settings.php'], true) && viewing_as() && !is_test_account(viewing_as())) {
  http_response_code(403);
  header('Cache-Control: no-store');
  exit('You are viewing as someone else, so this wasn’t saved. Use “Back to admin” at the top of the page first.');
}
