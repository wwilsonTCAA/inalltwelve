<?php
require __DIR__ . '/app/bootstrap.php';
if (current_user()) redirect('/account.php');
$err = null; $email = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $email = strtolower(trim($_POST['email'] ?? ''));
  $pw = $_POST['password'] ?? '';
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $err = 'Enter a valid email address.';
  elseif (strlen($pw) < 8) $err = 'Use at least 8 characters for your password.';
  else {
    $st = db()->prepare('SELECT id FROM users WHERE email = ?'); $st->execute([$email]);
    if ($st->fetch()) $err = 'That email already has an account. Log in instead.';
    else {
      db()->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')->execute([$email, password_hash($pw, PASSWORD_DEFAULT)]);
      log_in((int)db()->lastInsertId());
      redirect(safe_next($_GET['next'] ?? '/account.php'));
    }
  }
}
page_top('Create your account'); ?>
<h1>Create your account</h1>
<?= notice($err) ?>
<form method="post" class="form">
  <?= csrf_field() ?>
  <label>Email<input type="email" name="email" value="<?= h($email) ?>" required autocomplete="email"></label>
  <label>Password<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>
  <button class="btn">Create account</button>
</form>
<p class="muted">Already a member? <a href="/login.php">Log in</a></p>
<?php page_bottom();
