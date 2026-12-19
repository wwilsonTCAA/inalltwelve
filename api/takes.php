<?php
// Recorded takes: a player recorded over the backing band (chord-map/record.js, docs/RECORDING-PLAN.md).
// A take is one audio file: left channel the microphone, right channel the band (taken from the app's own sound).
// Private: only the owner, and a teacher the owner is linked to once the owner shares it (take_can_hear()).
//
// GET  ?song=ID            -> {ok, can, teacher, items:[take...]} the caller's own takes for that song (?all=1 for every song)
// GET  ?student=ID         -> {ok, items} takes that student shared with the caller (a linked teacher)
// GET  ?file=ID            -> the audio, if the caller may hear it
// POST JSON {do:'start', song, title, mime, secs, bpm, key, lag}   -> {ok, id}
// POST ?do=chunk&id=ID&at=BYTES  (body: up to 2 MB of the file, in order; `at` = bytes already sent)
// POST JSON {do:'done', id, secs} | {do:'update', id, nudge, g, b, shared} | {do:'delete', id}
require __DIR__ . '/../app/bootstrap.php';
header('Cache-Control: private, no-store');
const TAKE_MAX_BYTES = 60 * 1024 * 1024;   // about an hour at the bit rate record.js asks for; record.js stops at 20 minutes
const TAKE_CHUNK = 2 * 1024 * 1024;
const TAKE_MIMES = ['audio/mp4' => 'm4a', 'audio/webm' => 'webm', 'audio/ogg' => 'ogg'];

function out(array $a, int $code = 200): never { http_response_code($code); header('Content-Type: application/json'); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
function own_take(int $id): array {
  takes_table();
  $u = current_user();
  $st = db()->prepare('SELECT * FROM takes WHERE id = ? AND user_id = ?');
  $st->execute([$id, (int)($u['id'] ?? 0)]);
  $t = $st->fetch();
  if (!$t) out(['ok' => false, 'why' => 'not found'], 404);
  return $t;
}
function take_json(array $t): array {
  return ['id' => (int)$t['id'], 'song' => $t['song_id'], 'title' => $t['song_title'], 'secs' => (float)$t['secs'], 'bpm' => (int)$t['bpm'],
    'key' => $t['song_key'], 'lag' => (int)$t['lag_ms'], 'nudge' => (int)$t['nudge_ms'], 'g' => (float)$t['gain_g'], 'b' => (float)$t['gain_b'],
    'shared' => (bool)$t['shared'], 'ready' => (bool)$t['ready'], 'bytes' => (int)$t['bytes'], 'at' => strtotime($t['created_at']) * 1000];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
  if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== $host) out(['ok' => false], 403);
  $u = current_user();
  if (!$u) out(['ok' => false, 'why' => 'Log in to keep takes.'], 403);
  takes_table();

  // a piece of the file
  if (($_GET['do'] ?? '') === 'chunk') {
    if (!can_record()) out(['ok' => false], 403);
    $t = own_take((int)($_GET['id'] ?? 0));
    if ($t['ready']) out(['ok' => false, 'why' => 'already finished'], 409);
    $data = (string)file_get_contents('php://input', false, null, 0, TAKE_CHUNK + 1);
    if ($data === '' || strlen($data) > TAKE_CHUNK) out(['ok' => false, 'why' => 'bad piece'], 400);
    $path = take_path($t);
    clearstatcache();
    $have = is_file($path) ? filesize($path) : 0;
    $at = (int)($_GET['at'] ?? -1);
    if ($at < $have && $at + strlen($data) <= $have) out(['ok' => true, 'have' => $have]);   // a retry of a piece already kept
    if ($at !== $have) out(['ok' => false, 'why' => 'out of order', 'have' => $have], 409);
    if ($have + strlen($data) > TAKE_MAX_BYTES) out(['ok' => false, 'why' => 'This take is too long to keep.'], 413);
    if (file_put_contents($path, $data, FILE_APPEND | LOCK_EX) === false) out(['ok' => false, 'why' => 'Couldn’t write the take on the server.'], 500);
    $have += strlen($data);
    db()->prepare('UPDATE takes SET bytes = ? WHERE id = ?')->execute([$have, $t['id']]);
    out(['ok' => true, 'have' => $have]);
  }

  $in = json_decode((string)file_get_contents('php://input', false, null, 0, 20000), true);
  if (!is_array($in)) out(['ok' => false], 400);
  $do = (string)($in['do'] ?? '');

  if ($do === 'start') {
    if (!can_record()) out(['ok' => false, 'why' => 'Recording isn’t open to your account yet.'], 403);
    $mime = strtolower(trim(explode(';', (string)($in['mime'] ?? ''))[0]));
    if (!isset(TAKE_MIMES[$mime])) out(['ok' => false, 'why' => 'This browser records in a format we can’t keep yet.'], 415);
    // room left?
    $st = db()->prepare('SELECT COALESCE(SUM(bytes), 0) FROM takes WHERE user_id = ?');
    $st->execute([$u['id']]);
    if ((int)$st->fetchColumn() > TAKES_MB_PER_USER * 1024 * 1024) out(['ok' => false, 'why' => 'Your takes are using all their space. Delete some old ones first.'], 413);
    // a start that never finished (closed tab) is cleared after a day
    $old = db()->prepare('SELECT * FROM takes WHERE user_id = ? AND ready = 0 AND created_at < NOW() - INTERVAL 1 DAY');
    $old->execute([$u['id']]);
    foreach ($old as $o) { @unlink(take_path($o)); db()->prepare('DELETE FROM takes WHERE id = ?')->execute([$o['id']]); }
    $song = mb_substr(preg_replace('/[^\w:.-]/u', '', (string)($in['song'] ?? '')), 0, 100);
    $title = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($in['title'] ?? ''))), 0, 160);
    $key = mb_substr(preg_replace('/[^\w#♭♯ -]/u', '', (string)($in['key'] ?? '')), 0, 12);
    $token = bin2hex(random_bytes(12));
    db()->prepare('INSERT INTO takes (user_id, token, song_id, song_title, mime, ext, secs, bpm, song_key, lag_ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
       ->execute([$u['id'], $token, $song, $title, $mime, TAKE_MIMES[$mime], max(0, min(7200, (float)($in['secs'] ?? 0))),
                  max(0, min(400, (int)($in['bpm'] ?? 0))), $key, max(0, min(1000, (int)($in['lag'] ?? 0)))]);
    out(['ok' => true, 'id' => (int)db()->lastInsertId()]);
  }

  $t = own_take((int)($in['id'] ?? 0));
  if ($do === 'done') {
    clearstatcache();
    if (!is_file(take_path($t)) || filesize(take_path($t)) < 1000) out(['ok' => false, 'why' => 'The take didn’t arrive.'], 400);
    db()->prepare('UPDATE takes SET ready = 1, secs = ? WHERE id = ?')->execute([max(0, min(7200, (float)($in['secs'] ?? $t['secs']))), $t['id']]);
    out(['ok' => true, 'take' => take_json(own_take((int)$t['id']))]);
  }
  if ($do === 'update') {
    $shared = !empty($in['shared']) ? 1 : 0;
    if ($shared && !teachers_of((int)$u['id'])) $shared = 0;
    db()->prepare('UPDATE takes SET nudge_ms = ?, gain_g = ?, gain_b = ?, shared = ? WHERE id = ?')
       ->execute([max(-1000, min(1000, (int)($in['nudge'] ?? $t['nudge_ms']))), max(0, min(1.5, (float)($in['g'] ?? $t['gain_g']))),
                  max(0, min(1.5, (float)($in['b'] ?? $t['gain_b']))), $shared, $t['id']]);
    out(['ok' => true, 'take' => take_json(own_take((int)$t['id']))]);
  }
  if ($do === 'delete') {
    @unlink(take_path($t));
    db()->prepare('DELETE FROM takes WHERE id = ?')->execute([$t['id']]);
    out(['ok' => true]);
  }
  out(['ok' => false], 400);
}

// the audio itself
if (isset($_GET['file'])) {
  takes_table();
  $st = db()->prepare('SELECT * FROM takes WHERE id = ? AND ready = 1');
  $st->execute([(int)$_GET['file']]);
  $t = $st->fetch();
  if (!$t || !take_can_hear($t) || !is_file(take_path($t))) { http_response_code(404); exit; }
  $path = take_path($t);
  header('Content-Type: ' . $t['mime']);
  header('Content-Length: ' . filesize($path));
  header('X-Content-Type-Options: nosniff');
  readfile($path);
  exit;
}

$u = current_user();
if (!$u) out(['ok' => true, 'can' => false, 'items' => []]);
takes_table();
if (isset($_GET['student'])) {
  $sid = (int)$_GET['student'];
  $st = db()->prepare('SELECT 1 FROM teacher_students WHERE teacher_id = ? AND student_id = ?');
  teacher_students_table();
  $st->execute([(int)$u['id'], $sid]);
  if (!$st->fetchColumn() || (viewing_as() && !is_test_account(viewing_as()))) out(['ok' => false], 403);
  out(['ok' => true, 'items' => array_map('take_json', shared_takes_of($sid))]);
}
if (viewing_as() && !is_test_account(viewing_as())) out(['ok' => true, 'can' => false, 'items' => []]);
if (!empty($_GET['all'])) {
  $st = db()->prepare('SELECT * FROM takes WHERE user_id = ? AND ready = 1 ORDER BY id DESC LIMIT 200');
  $st->execute([$u['id']]);
} else {
  $st = db()->prepare('SELECT * FROM takes WHERE user_id = ? AND song_id = ? AND ready = 1 ORDER BY id DESC LIMIT 100');
  $st->execute([$u['id'], (string)($_GET['song'] ?? '')]);
}
$used = db()->prepare('SELECT COALESCE(SUM(bytes), 0) FROM takes WHERE user_id = ?');
$used->execute([$u['id']]);
out(['ok' => true, 'can' => can_record(), 'teacher' => array_column(teachers_of((int)$u['id']), 'name'),
     'used' => (int)$used->fetchColumn(), 'room' => TAKES_MB_PER_USER * 1024 * 1024, 'items' => array_map('take_json', $st->fetchAll())]);
