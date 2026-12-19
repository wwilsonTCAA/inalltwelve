<?php
// Admin "View as": see the site as one teacher or student sees it, read-only. Started from /admin/accounts.php,
// stopped from the bar at the top of every page. See viewing_as() and the POST guard in app/bootstrap.php.
// Admin "Work as" (as=teacher|student|me): switch to the admin test teacher or test student (test_account()), where
// saving works, or back to yourself. Offered in the fretboard map's Settings, on /admin/ and in the bar at the top.
require __DIR__ . '/app/bootstrap.php';
csrf_check();
$me = real_user();
if (!is_admin($me)) { http_response_code(403); exit('This is for site admins.'); }
$as = (string)($_POST['as'] ?? '');
if ($as === 'me') {
  unset($_SESSION['view_uid']);
  $back = (string)($_POST['back'] ?? '');
  redirect(preg_match('#^/($|\?|chord-map/|admin/|students\.php|account\.php|settings\.php|practice\.php|contact\.php|privacy\.php)#', $back) && !str_starts_with($back, '//') ? $back : '/admin/');
}
if (isset(TEST_ROLES[$as])) {
  test_account($as === 'teacher' ? 'student' : 'teacher');   // make both, so they're linked
  $t = test_account($as);
  if ($t) { $_SESSION['view_uid'] = (int)$t['id']; redirect($as === 'teacher' ? '/students.php' : '/chord-map/'); }
  redirect('/admin/');
}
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
