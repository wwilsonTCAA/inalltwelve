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
// a logged-in student's practice is kept for their teacher (api/practice.php); never while an admin views as them
$real = real_user();
$pr = is_test_account(viewing_as()) ? viewing_as() : (viewing_as() ? null : $real);   // the admin test student logs too
if ($pr && ($pr['role'] ?? '') === 'student' && is_approved($pr) && !is_admin($pr))
  $html = preg_replace('/<body>/', '<body><script>window.IA12_PRACTICE=1</script>', $html, 1);
// an admin viewing as someone sees the same bar as on every other page
if (viewing_as()) $html = preg_replace('/<body>/', '<body>' . view_bar(), $html, 1);
// a student with a teacher gets the Lesson book tab (chord-map/book.js, api/lessons.php); also while an admin views as them
$cu = current_user();
if ($cu && ($cu['role'] ?? '') === 'student' && !is_admin($cu) && is_approved($cu)) {
  teacher_students_table();
  $has = db()->prepare('SELECT 1 FROM teacher_students WHERE student_id = ? LIMIT 1'); $has->execute([$cu['id']]);
  if ($has->fetchColumn()) $html = preg_replace('#</body>#', '<script>window.IA12_BOOK=1</script><script src="book.js?v=2"></script></body>', $html, 1);
}
// admins get a Work as switch in Settings: themselves, the test teacher or the test student
if (is_admin($real)) $html = preg_replace('#<div class="ctl keyhelp">#', '<div class="ctl workasctl"><span class="lbl">Admin: work as</span><div class="seg">' . work_as_switch('/chord-map/') . '</div><p class="status">Switch to the test teacher or test student to use the site as they do. What you do there is saved to those test accounts.</p></div>$0', $html, 1);
echo $html;
