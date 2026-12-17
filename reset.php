<?php
require __DIR__ . '/app/bootstrap.php';
$token = $_GET['token'] ?? '';
$st = db()->prepare('SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ?');
$st->execute([hash('sha256', $token), time()]);
$row = $st->fetch();
$err = null;
if ($row && $_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $pw = $_POST['password'] ?? '';
  if (strlen($pw) < 8) $err = 'Use at least 8 characters for your password.';
  else {
    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($pw, PASSWORD_DEFAULT), $row['user_id']]);
    db()->prepare('DELETE FROM password_resets WHERE user_id = ?')->execute([$row['user_id']]);
    log_in((int)$row['user_id']);
    redirect('/account.php');
  }
}
page_top('Choose a new password'); ?>
<h1>Choose a new password</h1>
<?php if (!$row): ?>
  <p class="notice err">This reset link has expired or was already used. <a href="/forgot.php">Send a new one</a>.</p>
<?php else: ?>
<?= notice($err) ?>
<form method="post" class="form">
  <?= csrf_field() ?>
  <label>New password<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>
  <button class="btn">Save password</button>
</form>
<?php endif; page_bottom();
