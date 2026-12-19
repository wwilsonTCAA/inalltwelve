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
// the Lessons tab (chord-map/book.js, api/lessons.php): every approved account that isn't a teacher, students and admins alike,
// also while an admin views or works as a student. IA12_BOOK is set before the main script, which shows "Save to Lessons" in Songs.
require_once __DIR__ . '/../app/lessons.php';
$cu = current_user();
if (has_lessons($cu)) {
  $html = preg_replace('/<body>/', '<body><script>window.IA12_BOOK=1</script>', $html, 1);
  $html = preg_replace('#</body>#', '<script src="book.js?v=7"></script></body>', $html, 1);
}
// the Dec 16 lesson grips built into the map ("Lesson" chord type) now show for admins only (OLD_LESSON in app.html)
if (is_admin($cu)) $html = preg_replace('/<body>/', '<body><script>window.IA12_ADMIN=1</script>', $html, 1);
// admins get a Work as switch in Settings: themselves, the test teacher or the test student
if (is_admin($real)) $html = preg_replace('#<div class="ctl keyhelp">#', '<div class="ctl workasctl"><span class="lbl">Admin: work as</span><div class="seg">' . work_as_switch('/chord-map/') . '</div><p class="status">Switch to the test teacher or test student to use the site as they do. What you do there is saved to those test accounts.</p></div>$0', $html, 1);
// the account menu at the top right of the app bar (assets/account-menu.js): who you are and which account you're using
$html = preg_replace('#</head>#', '<script>window.IA12_ME=' . menu_json() . '</script></head>', $html, 1);
echo $html;
