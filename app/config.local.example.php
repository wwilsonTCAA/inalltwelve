<?php
// Copy to config.local.php on the server and fill in. Do not commit config.local.php.
return [
  'site_url' => 'https://inalltwelve.com',
  'db_host' => 'localhost',
  'db_name' => 'CPANELUSER_inalltwelve',
  'db_user' => 'CPANELUSER_site',
  'db_pass' => '',
  'stripe_secret_key' => 'sk_test_...',
  'stripe_webhook_secret' => 'whsec_...',
  // student membership prices, from Stripe > Product catalog (amounts live only in Stripe, never on the site)
  'stripe_price_monthly' => 'price_...',            // $5 a month
  'stripe_price_yearly' => 'price_...',             // $40 a year
  'stripe_price_founding_yearly' => '',             // optional: $30 a year founding price
  'founding_until' => '',                           // optional: last day of the founding offer, e.g. '2027-12-31'
  'trial_days_with_teacher' => 30,                  // free days for students linked to a teacher (0 = none)
  'mail_from' => 'no-reply@inalltwelve.com',
  // true lets anyone use the chord map without logging in; normally false
  'chord_map_free' => false,
  // log-in emails that can open the admin pages and approve new logins (/admin/accounts.php)
  'admin_emails' => ['you@example.com'],
  // photo-of-a-chart import: a pay-as-you-go API key from https://platform.claude.com (empty = off).
  // Set a monthly spend limit on the key's workspace in the Claude Console too.
  'anthropic_api_key' => '',
  'chart_photo_daily_limit' => 30,   // photos per member per day (admins aren't limited)
  'chart_photo_monthly_cap' => 3000, // photos for the whole site per month (about $3 with Claude Haiku)
  // play along: a Google Cloud API key with the YouTube Data API v3 turned on, so students can pick a recording
  // from a list (empty = they paste a link instead). Free: about 100 searches a day; answers are cached a week.
  'youtube_api_key' => '',
  // record yourself over the band: 'admins' (default), 'everyone' (approved logins) or 'off'; and the space each person's takes may use
  'record_for' => 'admins',
  'takes_mb_per_user' => 300,
];
