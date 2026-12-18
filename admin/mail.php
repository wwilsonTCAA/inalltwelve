<?php
// Admin: emails the site handed to the mail server (contact form, sign-up alerts, approvals), plus a test button.
// "Handed over" means the server accepted it; whether it reached the inbox shows in cPanel > Email > Track Delivery.
require __DIR__ . '/../app/bootstrap.php';
$u = require_admin();
mail_log_table();
$msg = null; $ok = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $to = ($_POST['to'] ?? '') === 'me' ? $u['email'] : SUPPORT_EMAIL;
  $when = (new DateTime('now', new DateTimeZone('America/New_York')))->format('M j, g:i:s A');
  $ok = send_mail($to, "Test email from In All Twelve ($when)",
    "This is a test from " . SITE_URL . "/admin/mail.php, sent to $to at $when.\nIf it arrived, email from the site is working for this address.\n", '', 'test');
  $msg = $ok ? "Handed a test to the mail server for $to. Check that inbox (and Spam) in a minute or two."
             : "The mail server refused the test for $to. The reason is in the list below.";
}
$rows = db()->query('SELECT created_at, kind, to_addr, subject, ok, why FROM mail_log ORDER BY id DESC LIMIT 100')->fetchAll();
page_top('Email'); ?>
<style>
main.narrow{max-width:1000px}
.ml{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);overflow:hidden;font-size:14px;margin:16px 0 32px}
.ml th,.ml td{text-align:left;vertical-align:top;padding:9px 12px;border-bottom:1px solid var(--line)}
.ml th{font-size:12.5px;color:var(--muted);font-weight:700}
.ml .bad{color:#C4453A;font-weight:700}
.ml .why{color:var(--ink-soft);font-size:13px;word-break:break-word}
.tests{display:flex;gap:10px;flex-wrap:wrap}
</style>
<h1>Email</h1>
<p class="muted">Every email the site sends, newest first: contact form messages, new-login alerts and approvals. Mail goes out from <code><?= h(MAIL_FROM) ?></code>; contact messages go to <code><?= h(SUPPORT_EMAIL) ?></code>. “Handed over” means the server accepted it. To see whether it was delivered, open cPanel, then Email, then Track Delivery.</p>
<?= notice($msg, $ok ? 'ok' : 'err') ?>
<form method="post" class="tests">
  <?= csrf_field() ?>
  <button class="btn" name="to" value="support">Send a test to <?= h(SUPPORT_EMAIL) ?></button>
  <button class="btn ghost" name="to" value="me">Send a test straight to <?= h($u['email']) ?></button>
</form>
<table class="ml">
  <thead><tr><th>When</th><th>What</th><th>To</th><th>Subject</th><th>Result</th></tr></thead>
  <tbody>
  <?php if (!$rows): ?><tr><td colspan="5" class="muted">Nothing sent since this list started.</td></tr><?php endif; ?>
  <?php foreach ($rows as $r): ?>
    <tr>
      <td><?= h($r['created_at']) ?></td>
      <td><?= h($r['kind'] ?: 'other') ?></td>
      <td><?= h($r['to_addr']) ?></td>
      <td><?= h($r['subject']) ?></td>
      <td><?= $r['ok'] ? 'Handed over' : '<span class="bad">Refused</span>' ?><?php if ($r['why']): ?><div class="why"><?= h($r['why']) ?></div><?php endif; ?></td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
<?php page_bottom();
