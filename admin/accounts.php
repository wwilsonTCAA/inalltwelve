<?php
// Admin: approve or decline new teacher and student logins, and switch a login between teacher and student.
// See docs/INSTRUCTOR-PLAN.md, "Logins and approval".
require __DIR__ . '/../app/bootstrap.php';
$me = require_admin();
account_columns();

$tabs = ['pending' => 'Waiting', 'approved' => 'Approved', 'declined' => 'Declined'];
$tab = isset($tabs[$_GET['show'] ?? '']) ? $_GET['show'] : 'pending';
$msg = null;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $id = (int)($_POST['id'] ?? 0);
  $do = (string)($_POST['do'] ?? '');
  $st = db()->prepare('SELECT * FROM users WHERE id = ?'); $st->execute([$id]);
  $t = $st->fetch();
  if ($t && !is_admin($t)) {
    if ($do === 'approve' || $do === 'decline') {
      $new = $do === 'approve' ? 'approved' : 'declined';
      db()->prepare('UPDATE users SET status = ?, status_at = NOW(), status_by = ? WHERE id = ?')->execute([$new, $me['id'], $id]);
      if ($new === 'approved' && $t['status'] !== 'approved') {
        send_mail($t['email'], 'You’re approved on In All Twelve',
          'Hi ' . ($t['display_name'] ?: 'there') . ",\n\nYour " . strtolower(ROLES[$t['role']] ?? 'student') . " account on In All Twelve is approved. Log in to get started:\n" . SITE_URL . "/login.php\n");
      }
      $msg = ($t['display_name'] ?: $t['email']) . ($new === 'approved' ? ' is approved.' : ' is declined.');
    } elseif (str_starts_with($do, 'role:') && isset(ROLES[substr($do, 5)])) {
      db()->prepare('UPDATE users SET role = ? WHERE id = ?')->execute([substr($do, 5), $id]);
      $msg = ($t['display_name'] ?: $t['email']) . ' is now a ' . strtolower(ROLES[substr($do, 5)]) . '.';
    }
  }
  $_SESSION['flash'] = $msg;
  redirect('/admin/accounts.php?show=' . $tab);
}
$msg = $_SESSION['flash'] ?? null; unset($_SESSION['flash']);

$counts = array_fill_keys(array_keys($tabs), 0);
foreach (db()->query('SELECT email, status FROM users') as $r) if (isset($counts[$r['status']]) && !is_admin($r)) $counts[$r['status']]++;
$st = db()->prepare('SELECT id, email, display_name, role, status, status_at, created_at FROM users WHERE status = ? ORDER BY ' . ($tab === 'pending' ? 'created_at ASC' : 'COALESCE(status_at, created_at) DESC') . ' LIMIT 500');
$st->execute([$tab]);
$rows = $st->fetchAll();

page_top('Approve logins'); ?>
<style>
main.narrow{max-width:1000px}
.ac-bar{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;margin:0 0 18px}
.ac-bar a{color:var(--ink-soft)}.ac-bar a.on{color:var(--ink);font-weight:700;text-decoration:none}
.ac{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);overflow:hidden;font-size:15px}
.ac th,.ac td{text-align:left;vertical-align:middle;padding:11px 12px;border-bottom:1px solid var(--line)}
.ac th{font-size:12.5px;color:var(--muted);font-weight:700}
.ac .who b{display:block}.ac .who span,.ac .when{color:var(--muted);font-size:13.5px}
.ac .acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
.ac button{appearance:none;border:1px solid var(--line);background:none;color:var(--ink-soft);border-radius:8px;padding:6px 12px;font:600 13.5px var(--f-body);cursor:pointer;white-space:nowrap;min-height:34px}
.ac button.go{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.ac select{font:600 13.5px var(--f-body);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:6px 8px;min-height:34px}
.role{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700}
.role.teacher{border-color:var(--second);color:var(--second)}
@media (max-width:640px){.ac .when{display:none}.ac th.when{display:none}}
</style>
<h1>Approve logins</h1>
<p class="muted">Everyone who signs up waits here until you approve them. Approving sends them an email. Admins (the emails in <code>admin_emails</code>) are always approved and aren’t listed. <b>View as</b> shows the site the way that teacher or student sees it, read-only, until you press Back to admin.</p>
<?= notice($msg, 'ok') ?>
<div class="ac-bar">
  <?php foreach ($tabs as $k => $l): ?>
    <a class="<?= $k === $tab ? 'on' : '' ?>" href="?show=<?= $k ?>"><?= h($l) ?> (<?= $counts[$k] ?>)</a>
  <?php endforeach; ?>
</div>
<?php if (!$rows): ?>
  <p class="muted"><?= $tab === 'pending' ? 'Nobody is waiting.' : 'Nobody here.' ?></p>
<?php else: ?>
<table class="ac">
  <tr><th>Who</th><th>Login</th><th class="when"><?= $tab === 'pending' ? 'Signed up' : ($tab === 'approved' ? 'Approved' : 'Declined') ?></th><th></th></tr>
  <?php foreach ($rows as $r): if (is_admin($r)) continue; ?>
  <tr>
    <td class="who"><b><?= h($r['display_name'] ?: '(no name)') ?></b><span><?= h($r['email']) ?></span></td>
    <td>
      <form method="post" action="?show=<?= $tab ?>"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int)$r['id'] ?>">
        <select name="do" aria-label="Login type for <?= h($r['email']) ?>" onchange="this.form.submit()">
          <?php foreach (ROLES as $k => $l): ?><option value="role:<?= $k ?>" <?= $r['role'] === $k ? 'selected' : '' ?>><?= h($l) ?></option><?php endforeach; ?>
        </select>
        <noscript><button>Change</button></noscript>
      </form>
    </td>
    <td class="when"><?= h(date('M j, Y g:i a', strtotime($tab === 'pending' ? $r['created_at'] : ($r['status_at'] ?: $r['created_at'])))) ?></td>
    <td>
      <form method="post" action="?show=<?= $tab ?>" class="acts"><?= csrf_field() ?><input type="hidden" name="id" value="<?= (int)$r['id'] ?>">
        <?php if ($tab !== 'approved'): ?><button class="go" name="do" value="approve">Approve</button><?php endif; ?>
        <?php if ($tab !== 'declined'): ?><button name="do" value="decline"><?= $tab === 'approved' ? 'Remove access' : 'Decline' ?></button><?php endif; ?>
        <?php if ($tab === 'approved'): ?><button formaction="/view-as.php" name="uid" value="<?= (int)$r['id'] ?>" title="See the site as <?= h($r['display_name'] ?: $r['email']) ?> sees it">View as</button><?php endif; ?>
      </form>
    </td>
  </tr>
  <?php endforeach; ?>
</table>
<?php endif;
page_bottom();
