<?php
// A teacher's students and what each one practiced (app/practice-report.php). Students are linked to teachers by an admin
// on /admin/teachers.php. Admins see every student here.
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/practice-report.php';
$u = require_login();
if (!is_admin($u) && ($u['role'] ?? '') !== 'teacher') redirect('/practice.php');
if (!is_approved($u)) redirect('/account.php');
teacher_students_table();
$teacher = !is_admin($u);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $sid = (int)($_POST['id'] ?? 0);
  $date = (string)($_POST['last_lesson'] ?? '');
  if ($teacher && is_my_student($u, $sid)) {
    $ok = preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) && strtotime($date) && $date <= date('Y-m-d');
    db()->prepare('UPDATE teacher_students SET last_lesson = ? WHERE teacher_id = ? AND student_id = ?')->execute([$ok ? $date : null, $u['id'], $sid]);
  }
  redirect('/students.php?id=' . $sid . '&range=lesson');
}

if ($teacher) $list = students_of((int)$u['id']);
else $list = db()->query("SELECT id, email, display_name, status, NULL last_lesson FROM users WHERE role = 'student' AND status = 'approved' ORDER BY COALESCE(display_name, email)")->fetchAll();
$list = array_values(array_filter($list, fn($s) => !is_admin($s)));

$id = (int)($_GET['id'] ?? 0);
if ($id) {
  $s = null;
  foreach ($list as $r) if ((int)$r['id'] === $id) $s = $r;
  if (!$s || !is_my_student($u, $id)) {
    http_response_code(404); page_top('Student');
    echo '<h1>Not one of your students</h1><p class="muted">This student isn’t linked to your account. <a href="/students.php">Back to your students</a></p>';
    page_bottom(); exit;
  }
  $name = $s['display_name'] ?: $s['email'];
  $range = practice_range((string)($_GET['range'] ?? 'lesson'), $s['last_lesson']);
  page_top($name . ' · Practice'); ?>
  <style>main.narrow{max-width:860px}.pr-lesson{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 6px}.pr-lesson input{font:500 15px var(--f-body);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-height:36px}</style>
  <p style="margin:0 0 8px"><a href="/students.php">← Your students</a></p>
  <h1><?= h($name) ?></h1>
  <?php if ($teacher): ?>
  <form method="post" class="pr-lesson"><?= csrf_field() ?><input type="hidden" name="id" value="<?= $id ?>">
    <label for="ll" class="muted">Last lesson</label>
    <input type="date" id="ll" name="last_lesson" value="<?= h($s['last_lesson'] ?? '') ?>" max="<?= date('Y-m-d') ?>">
    <button class="btn ghost sm">Save</button>
    <button class="btn ghost sm" name="last_lesson" value="<?= date('Y-m-d') ?>">Lesson today</button>
  </form>
  <?php endif; ?>
  <?= range_switch('/students.php?id=' . $id, $range, (bool)$s['last_lesson']) ?>
  <?= practice_report(practice_summary($id, $range['from'], $range['to']), $range, $name) ?>
  <?php page_bottom(); exit;
}

$week = practice_range('7', null);
$tot = practice_totals(array_column($list, 'id'), $week['from'], $week['to']);
page_top('Your students'); ?>
<style>main.narrow{max-width:860px}
.st{list-style:none;padding:0;margin:18px 0;border-top:1px solid var(--line)}
.st li a{display:grid;grid-template-columns:1fr auto;gap:2px 16px;padding:14px 4px;border-bottom:1px solid var(--line);text-decoration:none;color:var(--ink)}
.st li a:hover b{text-decoration:underline}
.st .sub{color:var(--muted);font-size:14px}.st .n{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
</style>
<h1><?= $teacher ? 'Your students' : 'All students' ?></h1>
<p class="muted">What each student practiced on the fretboard map while logged in: time spent, songs played, and the keys and positions they worked on.<?= $teacher ? ' Set each student’s last lesson date to see everything since then.' : ' As admin you see every approved student; link students to teachers on <a href="/admin/teachers.php">Teachers and students</a>.' ?></p>
<?php if (!$list): ?>
  <div class="panel"><p><?= $teacher ? 'No students are linked to your account yet. Ask us to add them; soon you’ll be able to give students a code to join you.' : 'No approved students yet.' ?></p></div>
<?php else: ?>
<ul class="st">
<?php foreach ($list as $s): $t = $tot[(int)$s['id']] ?? ['s' => 0, 'last' => null]; ?>
  <li><a href="/students.php?id=<?= (int)$s['id'] ?>">
    <b><?= h($s['display_name'] ?: $s['email']) ?></b><span class="n"><?= h(mins_label($t['s'])) ?></span>
    <span class="sub">Last practiced <?= h(when_label($t['last'])) ?><?= $s['last_lesson'] ? ' · last lesson ' . h(date('M j', strtotime($s['last_lesson']))) : '' ?><?= $s['status'] !== 'approved' ? ' · login not approved' : '' ?></span><span class="sub" style="text-align:right">last 7 days</span>
  </a></li>
<?php endforeach; ?>
</ul>
<?php endif;
page_bottom();
