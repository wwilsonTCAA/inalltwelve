<?php
require __DIR__ . '/app/bootstrap.php';
csrf_check();
$u = require_login();
try {
  $s = stripe('POST', 'billing_portal/sessions', ['customer' => stripe_customer_for($u), 'return_url' => SITE_URL . '/account.php']);
  redirect($s['url']);
} catch (RuntimeException $e) {
  page_top('Billing'); echo notice('We couldn’t open billing. Please try again in a minute.'); page_bottom();
}
