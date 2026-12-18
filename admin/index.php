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
  ['/admin/play-debug.php', 'Play along debug', 'What the play-along listener measured on recordings played with ?debug: tempo, how sure it was, beat error, speaker delay.', ''],
  ['/admin/mail.php', 'Email', 'Every email the site sends (contact form, new logins, approvals), with a button to send a test.', ''],
];
page_top('Admin');
?>
<h1>Admin</h1>
<p class="muted">Tools for running In All Twelve. Only admins see this page.</p>
<section class="panel" style="margin:0 0 20px"><h2>Work as</h2><p class="muted" style="margin:0">Use the site as a teacher or a student. The test teacher and test student are linked to each other, and what you do as them is saved, so you can write a lesson as the teacher and open it as the student. Also in the fretboard map under Settings.</p><style>.workas button{appearance:none;border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:8px;padding:8px 14px;font:600 14.5px var(--f-body);cursor:pointer;min-height:40px}.workas button[aria-pressed="true"]{background:var(--ink);color:var(--surface)}</style><?= work_as_switch('/admin/') ?></section>
<ul class="adminlist">
<?php foreach ($tools as [$href, $name, $what, $badge]): ?>
  <li><a href="<?= h($href) ?>"><strong><?= h($name) ?></strong><?php if ($badge): ?> <span class="badge"><?= h($badge) ?></span><?php endif; ?></a><span class="muted"><?= h($what) ?></span></li>
<?php endforeach; ?>
</ul>
<?php page_bottom();
