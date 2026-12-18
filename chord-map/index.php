<?php
// Gate for the chord map: an approved teacher or student login (and, once payments are on, a membership for students).
// Set chord_map_free => true in config.local.php to open it to everyone without a login.
require __DIR__ . '/../app/bootstrap.php';
$u = current_user();
if (!can_use_tools($u)) {
  if (!$u) redirect('/login.php?next=' . urlencode('/chord-map/'));
  redirect('/account.php');
}
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: private');
readfile(__DIR__ . '/app.html');
