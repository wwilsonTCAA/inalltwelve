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
function current_user(bool $fresh = false): ?array {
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
function send_mail(string $to, string $subject, string $body, string $reply_to = ''): bool {
  $headers = 'From: ' . SITE_NAME . ' <' . MAIL_FROM . '>' . ($reply_to ? "\r\nReply-To: " . $reply_to : '')
    . "\r\nContent-Type: text/plain; charset=UTF-8";
  return @mail($to, mb_encode_mimeheader($subject, 'UTF-8'), $body, $headers);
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
function apply_subscription(array $sub): void {
  $end = $sub['current_period_end'] ?? ($sub['items']['data'][0]['current_period_end'] ?? null);
  db()->prepare('UPDATE users SET sub_id = ?, sub_status = ?, sub_period_end = ? WHERE stripe_customer_id = ?')
    ->execute([$sub['id'], $sub['status'], $end, $sub['customer']]);
}

/* ---------- page layout ---------- */
function page_top(string $title): void {
  $u = current_user();
  $theme = (($_COOKIE['iat_theme'] ?? '') === 'dark') ? 'dark' : 'light';
  echo '<!doctype html><html lang="en" data-theme="' . $theme . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
    . '<title>' . h($title) . ' · ' . SITE_NAME . '</title>'
    . '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    . '<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">'
    . '<link rel="icon" href="/favicon.svg?v=5" type="image/svg+xml"><link rel="icon" href="/favicon-32.png?v=5" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png?v=5"><link rel="stylesheet" href="/assets/tokens.css?v=20261218g"><script src="/assets/theme.js?v=3"></script><script src="/assets/analytics.js?v=3"></script><link rel="stylesheet" href="/assets/site.css?v=20261218i"></head><body><div class="wrap">'
    . '<nav><a class="brand" href="/"><i>12</i>In All Twelve</a><div class="navlinks">'
    . '<a href="/chord-map/">Fretboard map</a>' . (is_admin($u) ? '<a href="/admin/">Admin</a>' : '') . '<button type="button" class="link" data-theme-toggle>Light mode</button>'
    . ($u ? '<a href="/account.php">Account</a><form method="post" action="/logout.php" class="inline">' . csrf_field() . '<button class="link">Log out</button></form>'
          : '<a href="/login.php">Log in</a><a class="btn sm" href="/signup.php">Join</a>')
    . '</div></nav><main class="narrow">';
}
function page_bottom(): void {
  echo '</main><footer><span>© ' . date('Y') . ' In All Twelve · <a href="/contact.php">Contact</a> · <a href="/privacy.php">Privacy</a></span></footer></div></body></html>';
}
function notice(?string $msg, string $kind = 'err'): string {
  return $msg ? '<p class="notice ' . $kind . '">' . h($msg) . '</p>' : '';
}
