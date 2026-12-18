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
  'stripe_price_id' => 'price_...',
  'mail_from' => 'no-reply@inalltwelve.com',
  'chord_map_free' => false,
  // log-in emails that can open the admin pages, e.g. /admin/voice.php
  'admin_emails' => ['you@example.com'],
];
