<?php
// Practice history for a student's teacher. The fretboard map sends a short note about every 30 seconds of real use
// (see "practice history" in chord-map/app.html). Only kept for an approved, logged-in student, and never while an admin
// is viewing as them (the POST guard in app/bootstrap.php refuses those). Never receives typed or spoken words.
require __DIR__ . '/../app/bootstrap.php';
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit; }
$u = is_test_account(viewing_as()) ? viewing_as() : real_user();   // the admin test student logs like a real one
if (!$u || (viewing_as() && !is_test_account(viewing_as())) || is_admin($u) || ($u['role'] ?? '') !== 'student' || !is_approved($u)) { http_response_code(204); exit; }
$in = json_decode((string)file_get_contents('php://input', false, null, 0, 4000), true);
if (!is_array($in)) { http_response_code(400); exit; }
$secs = max(0, min(60, (int)($in['s'] ?? 0)));
if ($secs < 1) { http_response_code(204); exit; }
$txt = fn($k, $n) => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($in[$k] ?? ''))), 0, $n);
$inst = in_array($in['inst'] ?? '', ['guitar', 'bass', 'piano'], true) ? $in['inst'] : '';
$row = [$txt('sec', 20), $inst, $txt('song', 120), $txt('key', 8), max(0, min(400, (int)($in['bpm'] ?? 0))), empty($in['play']) ? 0 : 1, $txt('focus', 60)];
practice_table();
$db = db();
// a note within 20 seconds of the last one (two tabs, or leaving the page) adds to that row instead, up to 90 seconds
$last = $db->prepare('SELECT id, seconds FROM practice_beats WHERE user_id = ? AND at > NOW() - INTERVAL 20 SECOND ORDER BY id DESC LIMIT 1');
$last->execute([$u['id']]);
if ($l = $last->fetch()) {
  $db->prepare('UPDATE practice_beats SET seconds = LEAST(90, seconds + ?) WHERE id = ?')->execute([$secs, $l['id']]);
} else {
  $db->prepare('INSERT INTO practice_beats (user_id, seconds, section, instrument, song, song_key, bpm, playing, focus) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
     ->execute(array_merge([$u['id'], $secs], $row));
}
if (random_int(1, 500) === 1) $db->exec('DELETE FROM practice_beats WHERE at < NOW() - INTERVAL 13 MONTH');
http_response_code(204);
