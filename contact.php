<?php
/* Contact form: name, email and message (all required) go by email to SUPPORT_EMAIL, with Reply-To set to the sender,
   so pressing Reply in the inbox answers them. Spam guards: CSRF token, a hidden "website" field that only bots fill,
   a minimum of 3 seconds between showing the form and sending it, and at most 5 messages per IP per hour. */
require __DIR__ . '/app/bootstrap.php';
$u = current_user();
$name = $u['display_name'] ?? '';
$email = $u['email'] ?? '';
$topic = '';
$message = '';
$err = null;
$sent = false;
const TOPICS = ['Question', 'Problem with the site', 'Idea or request', 'My account or data', 'Teaching with In All Twelve', 'Something else'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $clean = fn($v, int $n) => mb_substr(trim(preg_replace('/[\r\n\t]+/u', ' ', (string)$v)), 0, $n);
  $name = $clean($_POST['name'] ?? '', 100);
  $email = $clean($_POST['email'] ?? '', 255);
  $topic = in_array($_POST['topic'] ?? '', TOPICS, true) ? $_POST['topic'] : 'Something else';
  $message = mb_substr(trim(str_replace("\r\n", "\n", (string)($_POST['message'] ?? ''))), 0, 5000);
  $shownAt = (int)($_SESSION['contact_shown'] ?? 0);
  if (($_POST['website'] ?? '') !== '' || !$shownAt || time() - $shownAt < 3) {
    $sent = true;   // looks like a bot: answer as if sent, send nothing
  } elseif ($name === '') {
    $err = 'Please add your name.';
  } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $err = 'Please add an email address we can reply to.';
  } elseif (mb_strlen($message) < 5) {
    $err = 'Please write your message.';
  } elseif (contact_too_many()) {
    $err = 'Too many messages from here in the last hour. Please try again later, or email ' . SUPPORT_EMAIL . '.';
  } else {
    $body = "Name: $name\nEmail: $email\nTopic: $topic\n"
      . ($u ? 'Logged in as: ' . $u['email'] . ' (' . role_label($u) . ")\n" : "Not logged in\n")
      . 'Sent: ' . (new DateTime('now', new DateTimeZone('America/New_York')))->format('M j, Y g:i A T') . "\n\n" . $message . "\n\n-- \nSent from the contact form at " . SITE_URL . "/contact.php. Reply to answer them.\n";
    $replyTo = mb_encode_mimeheader($name, 'UTF-8') . ' <' . $email . '>';
    if (send_mail(SUPPORT_EMAIL, "Contact: $topic from $name", $body, $replyTo, 'contact')) {
      contact_record_send();
      $sent = true;
    } else {
      $err = 'Your message couldn’t be sent just now. Please try again, or email ' . SUPPORT_EMAIL . '.';
    }
  }
}
if (!$sent) $_SESSION['contact_shown'] = time();

page_top('Contact'); ?>
<h1>Contact us</h1>
<?php if ($sent): ?>
  <p class="notice ok">Thanks<?= $name ? ', ' . h($name) : '' ?>. Your message is on its way, and we’ll reply to <?= h($email ?: 'your email') ?>, usually within a couple of days.</p>
  <p><a href="/">Back to the homepage</a></p>
<?php else: ?>
<p class="muted">Questions, problems, ideas for the site, or a request about your data: send us a note and we’ll write back by email.</p>
<?= notice($err) ?>
<form method="post" class="form">
  <?= csrf_field() ?>
  <label>Your name<input type="text" name="name" required maxlength="100" autocomplete="name" value="<?= h($name) ?>"></label>
  <label>Your email<input type="email" name="email" required maxlength="255" autocomplete="email" value="<?= h($email) ?>"></label>
  <label>What it’s about<select name="topic"><?php foreach (TOPICS as $t): ?><option<?= $t === $topic ? ' selected' : '' ?>><?= h($t) ?></option><?php endforeach; ?></select></label>
  <label>Message<textarea name="message" required maxlength="5000" rows="7"><?= h($message) ?></textarea></label>
  <label class="hp" aria-hidden="true">Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
  <button class="btn">Send message</button>
</form>
<p class="muted">We only use your details to reply. See <a href="/privacy.php">Privacy</a>.</p>
<?php endif; page_bottom();
