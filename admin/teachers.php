<?php
// Admin: choose which students each teacher sees on their Students page (/students.php).
// For now links are made by hand here; a join code the teacher hands out comes later.
require __DIR__ . '/../app/bootstrap.php';
$me = require_admin();
account_columns();
teacher_students_table();
$msg = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $tid = (int)($_POST['teacher'] ?? 0);
  $sid = (int)($_POST['student'] ?? 0);
  $get = db()->prepare('SELECT * FROM users WHERE id = ?');
  $get->execute([$tid]); $t = $get->fetch();
  $get->execute([$sid]); $s = $get->fetch();
  $name = fn($u) => $u['display_name'] ?: $u['email'];
  if (!$t || !$s || $t['role'] !== 'teacher' || $s['role'] !== 'student' || is_admin($t) || is_admin($s)) {
    $msg = 'Pick a teacher and a student.';
  } elseif (($_POST['do'] ?? '') === 'add') {
    db()->prepare('INSERT IGNORE INTO teacher_students (teacher_id, student_id) VALUES (?, ?)')->execute([$tid, $sid]);
    $msg = $name($s) . ' is now one of ' . $name($t) . '’s students.';
  } elseif (($_POST['do'] ?? '') === 'remove') {
    db()->prepare('DELETE FROM teacher_students WHERE teacher_id = ? AND student_id = ?')->execute([$tid, $sid]);
    $msg = $name($s) . ' is no longer one of ' . $name($t) . '’s students.';
  }
  $_SESSION['flash'] = $msg;
  redirect('/admin/teachers.php');
}
$msg = $_SESSION['flash'] ?? null; unset($_SESSION['flash']);

$people = db()->query("SELECT id, email, display_name, role, status FROM users WHERE status <> 'declined' ORDER BY COALESCE(display_name, email)")->fetchAll();
$people = array_values(array_filter($people, fn($u) => !is_admin($u)));
$teachers = array_values(array_filter($people, fn($u) => $u['role'] === 'teacher'));
$students = array_values(array_filter($people, fn($u) => $u['role'] === 'student'));
$label = fn($u) => ($u['display_name'] ?: '(no name)') . ' · ' . $u['email'] . ($u['status'] === 'pending' ? ' (waiting for approval)' : '');

page_top('Teachers and students'); ?>
<style>
main.narrow{max-width:900px}
.tch{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);padding:16px 18px;margin:0 0 16px}
.tch h2{margin:0 0 2px;font-size:19px}.tch .muted{font-size:14px}
.tch ul{list-style:none;padding:0;margin:12px 0;border-top:1px solid var(--line)}
.tch li{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line)}
.tch li span{color:var(--muted);font-size:13.5px}
.tch form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0}
.tch select{font:500 14px var(--f-body);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-height:36px;max-width:100%}
.tch button{appearance:none;border:1px solid var(--line);background:none;color:var(--ink-soft);border-radius:8px;padding:6px 12px;font:600 13.5px var(--f-body);cursor:pointer;min-height:34px}
.tch button.go{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
</style>
<h1>Teachers and students</h1>
<p class="muted">Choose which students each teacher sees. A teacher’s <b>Students</b> page shows those students’ practice: time spent, songs played and what they worked on in the fretboard map. To make someone a teacher, change their login type on <a href="/admin/accounts.php?show=approved">Accounts</a>.</p>
<?= notice($msg, 'ok') ?>
<?php if (!$teachers): ?>
  <p class="muted">No teacher logins yet.</p>
<?php endif; ?>
<?php foreach ($teachers as $t): $mine = students_of((int)$t['id']); $ids = array_column($mine, 'id'); ?>
  <section class="tch">
    <h2><?= h($t['display_name'] ?: $t['email']) ?></h2>
    <p class="muted"><?= h($t['email']) ?> · <?= count($mine) === 1 ? '1 student' : count($mine) . ' students' ?></p>
    <?php if ($mine): ?><ul>
      <?php foreach ($mine as $s): ?>
        <li><div><b><?= h($s['display_name'] ?: '(no name)') ?></b> <span><?= h($s['email']) ?></span></div>
          <form method="post"><?= csrf_field() ?><input type="hidden" name="teacher" value="<?= (int)$t['id'] ?>"><input type="hidden" name="student" value="<?= (int)$s['id'] ?>">
            <button name="do" value="remove">Remove</button></form></li>
      <?php endforeach; ?>
    </ul><?php endif; ?>
    <?php $left = array_filter($students, fn($s) => !in_array($s['id'], $ids)); if ($left): ?>
    <form method="post" style="margin-top:10px"><?= csrf_field() ?><input type="hidden" name="teacher" value="<?= (int)$t['id'] ?>">
      <select name="student" aria-label="Student to add for <?= h($t['display_name'] ?: $t['email']) ?>">
        <?php foreach ($left as $s): ?><option value="<?= (int)$s['id'] ?>"><?= h($label($s)) ?></option><?php endforeach; ?>
      </select>
      <button class="go" name="do" value="add">Add student</button>
    </form>
    <?php elseif (!$students): ?><p class="muted">No student logins yet.</p><?php endif; ?>
  </section>
<?php endforeach;
page_bottom();
