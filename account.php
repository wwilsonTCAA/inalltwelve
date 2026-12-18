<?php
require __DIR__ . '/app/bootstrap.php';
$u = require_login();
$msg = isset($_GET['welcome']) ? 'Thanks for joining. Your membership is being activated; refresh in a moment if it isn’t shown yet.' : null;
page_top('Your account'); ?>
<h1>Your account</h1>
<?= notice($msg, 'ok') ?>
<p class="muted">Signed in as <?= h($u['email']) ?></p>
<?php if (is_member($u)): ?>
  <div class="panel">
    <h2>Membership: active</h2>
    <?php if ($u['sub_period_end']): ?><p class="muted">Renews or ends on <?= h(date('F j, Y', (int)$u['sub_period_end'])) ?>.</p><?php endif; ?>
    <a class="btn" href="/chord-map/">Open the fretboard map</a>
    <form method="post" action="/billing.php" class="inline"><?= csrf_field() ?><button class="btn ghost">Manage billing or cancel</button></form>
  </div>
<?php else: ?>
  <div class="panel">
    <h2>Become a member</h2>
    <p>Membership gives you ongoing access to every tool on In All Twelve, and new ones as they arrive.</p>
    <?php if ($u['sub_status'] === 'past_due'): ?><p class="notice err">Your last payment didn’t go through. Update your card to keep access.</p><?php endif; ?>
    <?php if (STRIPE_READY): ?>
    <form method="post" action="/subscribe.php" class="inline"><?= csrf_field() ?><button class="btn">Subscribe</button></form>
    <?php else: ?>
    <p class="muted">Memberships open soon. Until then the fretboard map is free to use.</p>
    <a class="btn" href="/chord-map/">Open the fretboard map</a>
    <?php endif; ?>
    <?php if ($u['stripe_customer_id']): ?><form method="post" action="/billing.php" class="inline"><?= csrf_field() ?><button class="btn ghost">Billing history</button></form><?php endif; ?>
  </div>
<?php endif; ?>
<?php if (is_admin($u)): ?>
  <p style="margin-top:20px"><a href="/admin/voice.php">Commands the fretboard map missed</a></p>
<?php endif;
page_bottom();
