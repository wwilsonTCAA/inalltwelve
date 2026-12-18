<?php
// Shared play-along timings for songbook tunes (chord-map/app.html, "play along with a recording").
// A teacher or admin sets where bar 1 falls in a YouTube recording once; everyone who picks that recording gets it,
// so students need no microphone and no tapping.
// GET ?song=bk-...            -> {ok, items:[{v, title, m:[[video seconds, chart beat], ...], off}]}, newest first
// POST JSON {song, v, m, off, title}   (teachers and admins) saves one; {do:'remove', song, v} takes it away.
require __DIR__ . '/../app/bootstrap.php';
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
$okSong = fn($s) => is_string($s) && preg_match('/^bk-[a-z0-9-]{1,70}$/', $s);
$okVid = fn($v) => is_string($v) && preg_match('/^[\w-]{11}$/', $v);

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
  if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== $host) { http_response_code(403); exit('{"ok":false}'); }
  $u = current_user();
  if (!$u || !(is_admin($u) || (is_approved($u) && ($u['role'] ?? '') === 'teacher'))) { http_response_code(403); exit('{"ok":false}'); }
  $in = json_decode((string)file_get_contents('php://input', false, null, 0, 40000), true);
  if (!is_array($in) || !$okSong($in['song'] ?? null) || !$okVid($in['v'] ?? null)) { http_response_code(400); exit('{"ok":false}'); }
  play_syncs_table();
  if (($in['do'] ?? '') === 'remove') {
    db()->prepare('DELETE FROM play_syncs WHERE song_id = ? AND video_id = ?')->execute([$in['song'], $in['v']]);
    exit('{"ok":true}');
  }
  // the pins: [video seconds, chart beat], both rising, at most 600
  $m = [];
  foreach ((array)($in['m'] ?? []) as $p) {
    if (!is_array($p) || count($p) !== 2 || !is_numeric($p[0]) || !is_numeric($p[1])) { http_response_code(400); exit('{"ok":false}'); }
    $t = round((float)$p[0], 3); $b = round((float)$p[1], 3);
    if ($t < 0 || $t > 36000 || abs($b) > 100000) { http_response_code(400); exit('{"ok":false}'); }
    if ($m && ($t <= end($m)[0] || $b <= end($m)[1])) { http_response_code(400); exit('{"ok":false}'); }
    $m[] = [$t, $b];
  }
  if (count($m) < 2 || count($m) > 600) { http_response_code(400); exit('{"ok":false}'); }
  $off = max(-2, min(2, (float)($in['off'] ?? 0)));
  $title = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($in['title'] ?? ''))), 0, 160);
  db()->prepare('REPLACE INTO play_syncs (song_id, video_id, map, off_s, title, set_by) VALUES (?, ?, ?, ?, ?, ?)')
     ->execute([$in['song'], $in['v'], json_encode($m), $off, $title, (int)$u['id']]);
  exit('{"ok":true}');
}

$song = $_GET['song'] ?? '';
if (!$okSong($song)) { http_response_code(400); exit('{"ok":false}'); }
play_syncs_table();
$st = db()->prepare('SELECT video_id, title, map, off_s FROM play_syncs WHERE song_id = ? ORDER BY updated_at DESC LIMIT 8');
$st->execute([$song]);
$items = [];
foreach ($st as $r) $items[] = ['v' => $r['video_id'], 'title' => $r['title'], 'm' => json_decode($r['map'], true) ?: [], 'off' => (float)$r['off_s']];
echo json_encode(['ok' => true, 'items' => $items]);
