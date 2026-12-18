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
$html = file_get_contents(__DIR__ . '/app.html');
// admins get an Admin link in the app bar, just before the dark/light switch
if (is_admin($u)) $html = preg_replace('/<button[^>]*class="iconbtn"[^>]*data-theme-toggle/', '<a class="iconbtn" href="/admin/" title="Admin pages" style="text-decoration:none;padding:0 12px;width:auto">Admin</a>$0', $html, 1);
echo $html;
