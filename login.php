<?php
require __DIR__ . '/app/bootstrap.php';
$next = safe_next($_GET['next'] ?? null);
if (current_user()) redirect($next);
$err = null; $email = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $email = strtolower(trim($_POST['email'] ?? ''));
  if (too_many_attempts()) $err = 'Too many tries. Wait 15 minutes, or reset your password.';
  else {
    $st = db()->prepare('SELECT id, password_hash FROM users WHERE email = ?'); $st->execute([$email]);
    $u = $st->fetch();
    if ($u && password_verify($_POST['password'] ?? '', $u['password_hash'])) {
      if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT))
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($_POST['password'], PASSWORD_DEFAULT), $u['id']]);
      log_in((int)$u['id']);
      redirect($next);
    }
    record_failed_attempt();
    $err = 'That email and password don’t match.';
  }
}
page_top('Log in'); ?>
<h1>Log in</h1>
<?= notice($err) ?>
<form method="post" class="form">
  <?= csrf_field() ?>
  <label>Email<input type="email" name="email" value="<?= h($email) ?>" required autocomplete="email"></label>
  <label>Password<input type="password" name="password" required autocomplete="current-password"></label>
  <button class="btn">Log in</button>
</form>
<p class="muted"><a href="/forgot.php">Forgot your password?</a> · New here? <a href="/signup.php">Create an account</a></p>
<?php page_bottom();
