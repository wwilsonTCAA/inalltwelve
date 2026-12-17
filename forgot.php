<?php
require __DIR__ . '/app/bootstrap.php';
$sent = false;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $email = strtolower(trim($_POST['email'] ?? ''));
  $st = db()->prepare('SELECT id FROM users WHERE email = ?'); $st->execute([$email]);
  if ($u = $st->fetch()) {
    $token = bin2hex(random_bytes(32));
    db()->prepare('DELETE FROM password_resets WHERE user_id = ?')->execute([$u['id']]);
    db()->prepare('INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
      ->execute([$u['id'], hash('sha256', $token), time() + 3600]);
    $link = SITE_URL . '/reset.php?token=' . $token;
    mail($email, 'Reset your In All Twelve password',
      "Someone asked to reset the password for this email on In All Twelve.\n\nTo choose a new password, open this link within an hour:\n$link\n\nIf it wasn't you, you can ignore this email.",
      'From: ' . SITE_NAME . ' <' . MAIL_FROM . '>');
  }
  $sent = true; // same answer whether or not the email exists
}
page_top('Reset your password'); ?>
<h1>Reset your password</h1>
<?php if ($sent): ?>
  <p class="notice ok">If that email has an account, a reset link is on its way. Check your inbox and spam folder.</p>
<?php else: ?>
<form method="post" class="form">
  <?= csrf_field() ?>
  <label>Email<input type="email" name="email" required autocomplete="email"></label>
  <button class="btn">Send reset link</button>
</form>
<?php endif; page_bottom();
