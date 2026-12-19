<?php
require __DIR__ . '/app/bootstrap.php';
$u = require_login();
$msg = isset($_GET['welcome']) ? 'Thanks for joining. Your membership is being activated; refresh in a moment if it isn’t shown yet.' : null;
page_top('Your account'); ?>
<h1>Your account</h1>
<?= notice($msg, 'ok') ?>
<p class="muted">Signed in as <?= h($u['display_name'] ? $u['display_name'] . ' (' . $u['email'] . ')' : $u['email']) ?> · <?= h(role_label($u)) ?> login · <a href="/settings.php">Name, picture and password</a></p>
<span id="billing"></span>
<?php if (!is_approved($u)): ?>
  <div class="panel">
    <?php if (($u['status'] ?? '') === 'declined'): ?>
      <h2>This account wasn’t approved</h2>
      <p>If you think that’s a mistake, ask the person who invited you to get in touch with us.</p>
    <?php else: ?>
      <h2>Waiting for approval</h2>
      <p>Thanks for signing up as a <?= h(strtolower(role_label($u))) ?>. Every new account is approved by hand for now. We’ll email you at <?= h($u['email']) ?> as soon as yours is, and then the fretboard map and your tools open up here.</p>
    <?php endif; ?>
  </div>
<?php elseif (is_member($u)): ?>
  <div class="panel">
    <h2>Membership: active</h2>
    <?php if ($u['sub_period_end']): ?><p class="muted">Renews or ends on <?= h(date('F j, Y', (int)$u['sub_period_end'])) ?>.</p><?php endif; ?>
    <a class="btn" href="/chord-map/">Open the fretboard map</a>
    <form method="post" action="/billing.php" class="inline"><?= csrf_field() ?><button class="btn ghost">Manage billing or cancel</button></form>
  </div>
<?php elseif (can_use_tools($u)): ?>
  <div class="panel">
    <h2>You’re all set</h2>
    <p>Your account is approved<?= STRIPE_READY ? '' : ', and everything is free to use during the open beta' ?>.</p>
    <a class="btn" href="/chord-map/">Open the fretboard map</a>
    <?php if ($u['stripe_customer_id']): ?><form method="post" action="/billing.php" class="inline"><?= csrf_field() ?><button class="btn ghost">Billing history</button></form><?php endif; ?>
  </div>
<?php else: ?>
  <div class="panel">
<?php if (STRIPE_READY): ?>
    <h2>Become a member</h2>
    <p>Membership gives you ongoing access to every tool on In All Twelve, and new ones as they arrive.</p>
<?php else: ?>
    <h2>Waiting for approval</h2>
    <p>Your account is waiting to be approved. You’ll be able to open the fretboard map once it is.</p>
<?php endif; ?>
    <?php if ($u['sub_status'] === 'past_due'): ?><p class="notice err">Your last payment didn’t go through. Update your card to keep access.</p><?php endif; ?>
    <?php if (STRIPE_READY): $trial = trial_days_for($u); ?>
      <?php if ($trial): ?><p>Because you study with a teacher, your first <?= $trial ?> days are free. Cancel any time before then and you won’t be charged.</p><?php endif; ?>
      <?php if (has_both_plans()): ?>
        <form method="post" action="/subscribe.php" class="inline"><?= csrf_field() ?><input type="hidden" name="plan" value="yearly"><button class="btn">Join yearly (best value)</button></form>
        <form method="post" action="/subscribe.php" class="inline"><?= csrf_field() ?><input type="hidden" name="plan" value="monthly"><button class="btn ghost">Join monthly</button></form>
        <p class="muted">You’ll see the price on the secure payment page before you pay.</p>
      <?php else: ?>
        <form method="post" action="/subscribe.php" class="inline"><?= csrf_field() ?><button class="btn">Subscribe</button></form>
      <?php endif; ?>
    <?php endif; ?>
    <?php if ($u['stripe_customer_id']): ?><form method="post" action="/billing.php" class="inline"><?= csrf_field() ?><button class="btn ghost">Billing history</button></form><?php endif; ?>
  </div>
<?php endif; ?>
<?php if (is_approved($u) && !is_admin($u)): ?>
  <div class="panel" style="margin-top:16px">
  <?php if (($u['role'] ?? '') === 'teacher'): ?>
    <h2>Your students</h2>
    <p>See what each of your students practiced since their last lesson: time spent, songs played, and the keys and positions they worked on.</p>
    <a class="btn ghost" href="/students.php">Open your students</a>
  <?php else: ?>
    <h2>My practice</h2>
    <p>While you’re logged in, the fretboard map keeps a simple practice history: how long, which songs (key and tempo), and which keys and positions. You and your teacher can see it.</p>
    <a class="btn ghost" href="/practice.php">See my practice</a>
  <?php endif; ?>
  </div>
<?php endif; ?>
<?php if (is_admin($u)):
  $waiting = (int)db()->query("SELECT COUNT(*) FROM users WHERE status = 'pending'")->fetchColumn(); ?>
  <p style="margin-top:20px"><a href="/admin/accounts.php">Approve logins<?= $waiting ? ' (' . $waiting . ' waiting)' : '' ?></a> · <a href="/admin/voice.php">Commands the fretboard map missed</a></p>
<?php endif;
page_bottom();
