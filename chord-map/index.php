<?php
// Members-only gate for the chord map. Set chord_map_free => true in config.local.php to open it to everyone.
require __DIR__ . '/../app/bootstrap.php';
$u = current_user();
if (!CHORD_MAP_FREE && !is_member($u)) {
  if (!$u) redirect('/signup.php?next=' . urlencode('/chord-map/'));
  redirect('/account.php');
}
header('Content-Type: text/html; charset=utf-8');
readfile(__DIR__ . '/app.html');
