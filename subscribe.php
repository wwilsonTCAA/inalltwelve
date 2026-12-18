<?php
require __DIR__ . '/app/bootstrap.php';
csrf_check();
$u = require_login();
if (is_member($u) || !is_approved($u)) redirect('/account.php');
try {
  $s = stripe('POST', 'checkout/sessions', [
    'mode' => 'subscription',
    'customer' => stripe_customer_for($u),
    'client_reference_id' => $u['id'],
    'line_items' => [['price' => STRIPE_PRICE_ID, 'quantity' => 1]],
    'success_url' => SITE_URL . '/account.php?welcome=1',
    'cancel_url' => SITE_URL . '/account.php',
    'allow_promotion_codes' => 'true',
  ]);
  redirect($s['url']);
} catch (RuntimeException $e) {
  page_top('Subscribe'); echo notice('We couldn’t reach the payment page. Please try again in a minute.'); page_bottom();
}
