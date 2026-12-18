<?php
// Settings. Secrets live in config.local.php on the server only (never in the repo).
// Copy config.local.example.php to config.local.php on Bluehost and fill it in.
$local = __DIR__ . '/config.local.php';
if (!is_file($local)) { http_response_code(500); exit('Site is not configured yet.'); }
$C = require $local;
define('SITE_NAME', 'In All Twelve');
define('SITE_URL', rtrim($C['site_url'], '/'));
define('DB_HOST', $C['db_host'] ?? 'localhost');
define('DB_NAME', $C['db_name']);
define('DB_USER', $C['db_user']);
define('DB_PASS', $C['db_pass']);
define('STRIPE_SECRET_KEY', $C['stripe_secret_key']);
define('STRIPE_WEBHOOK_SECRET', $C['stripe_webhook_secret']);
define('STRIPE_PRICE_ID', $C['stripe_price_id']);
define('MAIL_FROM', $C['mail_from'] ?? 'no-reply@inalltwelve.com');
// accounts that can open the admin pages (e.g. /admin/voice.php)
define('ADMIN_EMAILS', array_values((array)($C['admin_emails'] ?? [])));
define('STRIPE_READY', str_starts_with(STRIPE_SECRET_KEY, 'sk_') && str_starts_with(STRIPE_PRICE_ID, 'price_'));
// true: anyone can use the chord map without logging in (an escape hatch).
// false (normal): an approved teacher or student login is needed; see can_use_tools() in bootstrap.php.
// Will (Dec 18): keep the site open for now. Set to true to make the chord map need an approved login.
// Sign-up and approval work either way.
define('LOGIN_REQUIRED', false);
define('CHORD_MAP_FREE', (bool)($C['chord_map_free'] ?? false) || !LOGIN_REQUIRED);
