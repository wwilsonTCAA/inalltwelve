<?php
// Stripe calls this URL when a subscription starts, renews, changes or ends.

require __DIR__ . '/app/bootstrap.php';
$payload = file_get_contents('php://input');
$sig = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '';
$t = null; $v1 = [];
foreach (explode(',', $sig) as $part) {
  [$k, $v] = array_pad(explode('=', $part, 2), 2, '');
  if ($k === 't') $t = $v; elseif ($k === 'v1') $v1[] = $v;
}
$expected = hash_hmac('sha256', $t . '.' . $payload, STRIPE_WEBHOOK_SECRET);
$ok = $t && abs(time() - (int)$t) < 300 && array_filter($v1, fn($x) => hash_equals($expected, $x));
if (!$ok) { http_response_code(400); exit('bad signature'); }

$event = json_decode($payload, true);
$obj = $event['data']['object'] ?? [];
switch ($event['type'] ?? '') {
  case 'checkout.session.completed':
    if (!empty($obj['subscription'])) apply_subscription(stripe('GET', 'subscriptions/' . $obj['subscription']));
    break;
  case 'customer.subscription.created':
  case 'customer.subscription.updated':
  case 'customer.subscription.deleted':
    apply_subscription($obj);
    break;
}
http_response_code(200);
echo 'ok';
