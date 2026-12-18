<?php
// A student's own practice history: the same report their teacher sees on /students.php.
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/practice-report.php';
$u = require_login();
if (is_admin($u) || ($u['role'] ?? '') === 'teacher') redirect('/students.php');
$range = practice_range((string)($_GET['range'] ?? '7'), null);
page_top('My practice'); ?>
<style>main.narrow{max-width:860px}</style>
<h1>My practice</h1>
<p class="muted">What you did on the fretboard map while logged in. If you have a teacher on In All Twelve, they see this too, so they know what you worked on before your next lesson. <a href="/privacy.php#practice">More about this</a></p>
<?= range_switch('/practice.php', $range, false) ?>
<?= practice_report(practice_summary((int)$u['id'], $range['from'], $range['to']), $range, 'You') ?>
<?php page_bottom();
