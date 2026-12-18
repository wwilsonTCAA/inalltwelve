<?php
// Admin "View as": see the site as one teacher or student sees it, read-only. Started from /admin/accounts.php,
// stopped from the bar at the top of every page. See viewing_as() and the POST guard in app/bootstrap.php.
require __DIR__ . '/app/bootstrap.php';
csrf_check();
$me = real_user();
if (!is_admin($me)) { http_response_code(403); exit('This is for site admins.'); }
if (!empty($_POST['stop'])) {
  unset($_SESSION['view_uid']);
  redirect('/admin/accounts.php?show=approved');
}
$st = db()->prepare('SELECT * FROM users WHERE id = ?');
$st->execute([(int)($_POST['uid'] ?? 0)]);
$t = $st->fetch();
if (!$t || is_admin($t)) redirect('/admin/accounts.php?show=approved');
$_SESSION['view_uid'] = (int)$t['id'];
redirect(($t['role'] ?? '') === 'teacher' ? '/students.php' : '/account.php');
