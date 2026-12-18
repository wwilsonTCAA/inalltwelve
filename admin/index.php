<?php
// Admin hub: one page that links every admin tool. Reached from the "Admin" link that admins see in the header.
require __DIR__ . '/../app/bootstrap.php';
$u = require_admin();
account_columns();
voice_misses_table();
$waiting = 0;
foreach (db()->query("SELECT email FROM users WHERE status = 'pending'") as $r) if (!is_admin($r)) $waiting++;
$missed = (int)db()->query('SELECT COUNT(*) FROM voice_misses WHERE handled = 0')->fetchColumn();
$tools = [
  ['/admin/accounts.php', 'Accounts', 'Approve or decline new teacher and student logins, and switch a login between teacher and student.', $waiting ? $waiting . ' waiting' : ''],
  ['/admin/teachers.php', 'Teachers and students', 'Choose which students each teacher sees, with their practice, on the teacher\'s Students page.', ''],
  ['/admin/voice.php', 'Missed commands', 'Voice and typed commands the fretboard map didn\'t understand, most common first.', $missed ? $missed . ' to check' : ''],
  ['/admin/chart-reads.php', 'Chart photo reads', 'Chart photos read this month: how many worked, why some failed, and what they cost.', ''],
  ['/admin/mail.php', 'Email', 'Every email the site sends (contact form, new logins, approvals), with a button to send a test.', ''],
];
page_top('Admin');
?>
<h1>Admin</h1>
<p class="muted">Tools for running In All Twelve. Only admins see this page.</p>
<ul class="adminlist">
<?php foreach ($tools as [$href, $name, $what, $badge]): ?>
  <li><a href="<?= h($href) ?>"><strong><?= h($name) ?></strong><?php if ($badge): ?> <span class="badge"><?= h($badge) ?></span><?php endif; ?></a><span class="muted"><?= h($what) ?></span></li>
<?php endforeach; ?>
</ul>
<?php page_bottom();
