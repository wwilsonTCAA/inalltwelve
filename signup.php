<?php
require __DIR__ . '/app/bootstrap.php';
if (current_user()) redirect('/account.php');
$err = null; $email = ''; $name = ''; $role = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $email = strtolower(trim($_POST['email'] ?? ''));
  $name = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($_POST['name'] ?? ''))), 0, 100);
  $role = (string)($_POST['role'] ?? '');
  $pw = $_POST['password'] ?? '';
  if ($name === '') $err = 'Enter your name.';
  elseif (!isset(ROLES[$role])) $err = 'Choose whether you’re a teacher or a student.';
  elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) $err = 'Enter a valid email address.';
  elseif (strlen($pw) < 8) $err = 'Use at least 8 characters for your password.';
  else {
    account_columns();
    $st = db()->prepare('SELECT id FROM users WHERE email = ?'); $st->execute([$email]);
    if ($st->fetch()) $err = 'That email already has an account. Log in instead.';
    else {
      $admin = is_admin(['email' => $email]);
      db()->prepare('INSERT INTO users (email, display_name, role, status, status_at, password_hash) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$email, $name, $role, $admin ? 'approved' : 'pending', $admin ? date('Y-m-d H:i:s') : null, password_hash($pw, PASSWORD_DEFAULT)]);
      $uid = (int)db()->lastInsertId();
      log_in($uid);
      if (!$admin) {
        foreach (ADMIN_EMAILS as $to) {
          send_mail($to, 'New ' . strtolower(ROLES[$role]) . ' login to approve: ' . $name,
            "$name ($email) signed up for In All Twelve as a " . strtolower(ROLES[$role]) . ".\n\nApprove or decline:\n" . SITE_URL . "/admin/accounts.php\n");
        }
        redirect('/account.php');
      }
      redirect(safe_next($_GET['next'] ?? '/account.php'));
    }
  }
}
page_top('Create your account'); ?>
<style>
.roles{display:grid;grid-template-columns:1fr 1fr;gap:10px;border:0;padding:0;margin:0}
.roles legend{font-weight:600;font-size:14px;margin:0 0 6px;padding:0}
.roles label{flex-direction:row;align-items:flex-start;gap:10px;border:1px solid var(--line);border-radius:10px;padding:12px;background:var(--bg);cursor:pointer;font-weight:700}
.roles label:has(input:checked){border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.roles input{margin:3px 0 0;accent-color:var(--accent)}
.roles small{display:block;font-weight:400;color:var(--muted);font-size:13px;margin-top:2px}
</style>
<h1>Create your account</h1>
<p class="muted">New accounts are approved by hand for now. You can log in right away, and we’ll email you once you’re approved.</p>
<?= notice($err) ?>
<form method="post" class="form">
  <?= csrf_field() ?>
  <fieldset class="roles">
    <legend>I’m a</legend>
    <label><input type="radio" name="role" value="student" required <?= $role === 'student' ? 'checked' : '' ?>><span>Student<small>Learning guitar, on my own or with a teacher</small></span></label>
    <label><input type="radio" name="role" value="teacher" <?= $role === 'teacher' ? 'checked' : '' ?>><span>Teacher<small>Giving lessons to students</small></span></label>
  </fieldset>
  <label>Your name<input type="text" name="name" value="<?= h($name) ?>" required maxlength="100" autocomplete="name"></label>
  <label>Email<input type="email" name="email" value="<?= h($email) ?>" required autocomplete="email"></label>
  <label>Password<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>
  <button class="btn">Create account</button>
</form>
<p class="muted">Already have an account? <a href="/login.php">Log in</a></p>
<?php page_bottom();
