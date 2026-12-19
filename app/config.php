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
define('STRIPE_SECRET_KEY', (string)($C['stripe_secret_key'] ?? ''));
define('STRIPE_WEBHOOK_SECRET', (string)($C['stripe_webhook_secret'] ?? ''));
// Student membership prices (Stripe price ids). Will (Dec 18): $5 a month or $40 a year, founding $30 a year,
// still in beta and subject to change, so amounts are never written on the site: they live only in Stripe
// and show on Stripe's checkout page. The old single 'stripe_price_id' still counts as the monthly price.
define('STRIPE_PRICE_MONTHLY', (string)($C['stripe_price_monthly'] ?? $C['stripe_price_id'] ?? ''));
define('STRIPE_PRICE_YEARLY', (string)($C['stripe_price_yearly'] ?? ''));
// optional founding offer: this yearly price is used instead of the normal one until 'founding_until' (YYYY-MM-DD).
// A subscriber keeps the price they joined at, so founding members keep it for as long as they stay.
define('STRIPE_PRICE_FOUNDING', (string)($C['stripe_price_founding_yearly'] ?? ''));
define('FOUNDING_UNTIL', (string)($C['founding_until'] ?? ''));
// free trial for students linked to a teacher (days; 0 = none). Students without a teacher get no trial.
define('TRIAL_DAYS_WITH_TEACHER', max(0, (int)($C['trial_days_with_teacher'] ?? 30)));
define('STRIPE_PRICE_ID', STRIPE_PRICE_MONTHLY);
define('MAIL_FROM', $C['mail_from'] ?? 'no-reply@inalltwelve.com');
// where the contact form and the privacy page send people (a cPanel forwarder to Will's inbox)
define('SUPPORT_EMAIL', $C['support_email'] ?? 'support@inalltwelve.com');
// accounts that can open the admin pages (e.g. /admin/voice.php)
// photo-of-a-chart import (api/chart-photo.php): off until an Anthropic API key is set
// a key written in brackets ['sk-ant-…'] still works: take the first piece of text
$__k = $C['anthropic_api_key'] ?? '';
while (is_array($__k)) $__k = reset($__k);
define('ANTHROPIC_API_KEY', trim((string)$__k));
unset($__k);
define('ANTHROPIC_API_URL', (string)($C['anthropic_api_url'] ?? 'https://api.anthropic.com/v1/messages'));
define('CHART_PHOTO_DAILY', max(1, (int)($C['chart_photo_daily_limit'] ?? 30)));
define('CHART_PHOTO_MONTHLY', max(1, (int)($C['chart_photo_monthly_cap'] ?? 3000)));
// play along: in-app YouTube search (api/yt-search.php); empty = students paste a link instead
define('YOUTUBE_API_KEY', trim((string)($C['youtube_api_key'] ?? '')));
// Record yourself over the band (chord-map/record.js, api/takes.php, docs/RECORDING-PLAN.md).
// 'admins' (Will, Dec 19: admins first), 'everyone' (every approved login) or 'off'. Takes are private to their owner
// and the teachers they share a take with; site admins can't play other people's takes.
define('RECORD_FOR', in_array($C['record_for'] ?? 'admins', ['admins', 'everyone', 'off'], true) ? ($C['record_for'] ?? 'admins') : 'admins');
define('TAKES_MB_PER_USER', max(20, (int)($C['takes_mb_per_user'] ?? 300)));
define('ADMIN_EMAILS', array_values((array)($C['admin_emails'] ?? [])));
define('STRIPE_READY', str_starts_with(STRIPE_SECRET_KEY, 'sk_') && (str_starts_with(STRIPE_PRICE_MONTHLY, 'price_') || str_starts_with(STRIPE_PRICE_YEARLY, 'price_')));
// true: anyone can use the chord map without logging in (an escape hatch).
// false (normal): an approved teacher or student login is needed; see can_use_tools() in bootstrap.php.
// Will (Dec 18): keep the site open for now. Set to true to make the chord map need an approved login.
// Sign-up and approval work either way.
define('LOGIN_REQUIRED', false);
define('CHORD_MAP_FREE', (bool)($C['chord_map_free'] ?? false) || !LOGIN_REQUIRED);
