<?php
// Account settings: your name, your picture (shown in the account menu at the top right) and your password.
// Always the person who is really logged in, also while an admin works or views as someone else (real_user()),
// so it is allowed past the read-only guard at the end of app/bootstrap.php.
require __DIR__ . '/app/bootstrap.php';
$me = real_user();
if (!$me) redirect('/login.php?next=' . urlencode('/settings.php'));
$ok = null; $err = null;

// A picture arrives as a small square image made in the browser (data URL in "avatar_data"),
// or, without JavaScript, as the file itself (at most 1 MB). Either way it must really be a JPEG, PNG or WebP.
function avatar_bytes(): ?string {
  $d = (string)($_POST['avatar_data'] ?? '');
  if ($d !== '' && preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $d, $m)) return base64_decode($m[2], true) ?: null;
  $f = $_FILES['avatar'] ?? null;
  if ($f && ($f['error'] ?? 1) === UPLOAD_ERR_OK && $f['size'] <= 1048576) return file_get_contents($f['tmp_name']) ?: null;
  return null;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $do = (string)($_POST['do'] ?? '');
  if ($do === 'profile') {
    $name = trim(preg_replace('/\s+/u', ' ', (string)($_POST['name'] ?? '')));
    if ($name === '' || mb_strlen($name) > 100) $err = 'Enter a name of up to 100 characters.';
    else {
      db()->prepare('UPDATE users SET display_name = ? WHERE id = ?')->execute([$name, $me['id']]);
      $ok = 'Saved.';
    }
    if (!$err && (($_POST['avatar_data'] ?? '') !== '' || (($_FILES['avatar']['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE))) {
      $img = avatar_bytes();
      $info = $img ? @getimagesizefromstring($img) : false;
      if (!$img || strlen($img) > 1048576) $err = 'That picture is too big. Pick one under 1 MB, or try again.';
      elseif (!$info || !in_array($info['mime'], ['image/jpeg', 'image/png', 'image/webp'], true)) $err = 'That file isn’t a picture we can use. Pick a JPEG, PNG or WebP.';
      else {
        db()->prepare('UPDATE users SET avatar = ?, avatar_at = ? WHERE id = ?')->execute([$img, time(), $me['id']]);
        $ok = 'Saved. Your new picture is at the top right.';
      }
    }
  } elseif ($do === 'remove_avatar') {
    db()->prepare('UPDATE users SET avatar = NULL, avatar_at = NULL WHERE id = ?')->execute([$me['id']]);
    $ok = 'Picture removed. Your initials show instead.';
  } elseif ($do === 'password') {
    $new = (string)($_POST['new'] ?? '');
    if (!password_verify((string)($_POST['current'] ?? ''), $me['password_hash'])) $err = 'Your current password isn’t right.';
    elseif (strlen($new) < 8) $err = 'Use at least 8 characters for your new password.';
    else {
      db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($new, PASSWORD_DEFAULT), $me['id']]);
      $ok = 'Password changed.';
    }
  }
  if ($ok && !$err) redirect('/settings.php?saved=' . urlencode($ok));
}
if (!$ok && !$err && isset($_GET['saved'])) $ok = mb_substr((string)$_GET['saved'], 0, 80);
$me = real_user(true);
$pic = avatar_url($me);

page_top('Account settings'); ?>
<h1>Account settings</h1>
<?= notice($err) ?><?= notice($ok, 'ok') ?>
<p class="muted"><?= h($me['email']) ?> · <?= h(role_label($me)) ?> login<?php if (viewing_as()): ?> · These are your own settings, not the account you’re using right now.<?php endif; ?></p>

<form method="post" enctype="multipart/form-data" class="form" id="profile">
  <?= csrf_field() ?><input type="hidden" name="do" value="profile"><input type="hidden" name="avatar_data" id="avatarData">
  <h2>Profile</h2>
  <div class="avrow">
    <span class="avbig" id="avPreview"><?php if ($pic): ?><img src="<?= h($pic) ?>" alt=""><?php else: ?><?= h(initials_of($me)) ?><?php endif; ?></span>
    <div class="avbtns">
      <label class="btn ghost sm avpick">Choose a picture<input type="file" name="avatar" id="avatarFile" accept="image/jpeg,image/png,image/webp,image/*"></label>
      <span class="muted" id="avNote">Optional. It shows in the menu at the top right. Without one, your initials show.</span>
    </div>
  </div>
  <label>Your name<input name="name" value="<?= h($me['display_name'] ?? '') ?>" maxlength="100" required autocomplete="name"></label>
  <button class="btn">Save</button>
</form>
<?php if ($pic): ?>
<form method="post" style="margin-top:8px"><?= csrf_field() ?><input type="hidden" name="do" value="remove_avatar"><button class="link">Remove picture</button></form>
<?php endif; ?>

<form method="post" class="form" style="margin-top:24px">
  <?= csrf_field() ?><input type="hidden" name="do" value="password">
  <h2>Password</h2>
  <label>Current password<input type="password" name="current" required autocomplete="current-password"></label>
  <label>New password<input type="password" name="new" required minlength="8" autocomplete="new-password"></label>
  <button class="btn">Change password</button>
  <p class="muted" style="margin:0">Forgot it? <a href="/forgot.php">Reset it by email</a>.</p>
</form>

<div class="panel" style="margin-top:24px">
  <h2>Billing and membership</h2>
  <p class="muted" style="margin:0"><?= STRIPE_READY ? 'Your membership, payment card and receipts.' : 'Everything is free during the open beta, so there’s nothing to pay yet.' ?></p>
  <a class="btn ghost sm" href="/account.php#billing">Open billing</a>
</div>

<style>
.avrow{display:flex;gap:16px;align-items:center}
.avbig{width:72px;height:72px;flex:none;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);font:700 26px var(--f-display)}
.avbig img{width:100%;height:100%;object-fit:cover;display:block}
.avbtns{display:flex;flex-direction:column;gap:6px;align-items:flex-start;font-size:14px}
.avpick{position:relative;overflow:hidden;align-self:flex-start!important}
.avpick input{position:absolute;inset:0;opacity:0;cursor:pointer}
</style>
<script>
/* Shrink the chosen picture to a 256 px square in the browser, so uploads stay small and every picture is the same shape. */
(function(){
  var f=document.getElementById('avatarFile'),out=document.getElementById('avatarData'),pv=document.getElementById('avPreview'),note=document.getElementById('avNote');
  if(!f||!window.FileReader)return;
  f.addEventListener('change',function(){
    var file=f.files&&f.files[0];if(!file)return;
    var url=URL.createObjectURL(file),img=new Image();
    img.onload=function(){
      var s=Math.min(img.naturalWidth,img.naturalHeight),c=document.createElement('canvas');c.width=c.height=256;
      c.getContext('2d').drawImage(img,(img.naturalWidth-s)/2,(img.naturalHeight-s)/2,s,s,0,0,256,256);
      out.value=c.toDataURL('image/jpeg',0.86);URL.revokeObjectURL(url);
      f.value='';   // send the small copy only
      pv.textContent='';var i=document.createElement('img');i.src=out.value;i.alt='';pv.appendChild(i);
      note.textContent='Looks good? Press Save.';
    };
    img.onerror=function(){note.textContent='That file isn’t a picture this browser can open. Try a JPEG or PNG.';};
    img.src=url;
  });
})();
</script>
<?php page_bottom();
