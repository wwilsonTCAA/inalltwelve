<?php
// Play along debug log: when the fretboard map is opened with ?debug, each time the listener analyses a
// recording it posts a few numbers here (tempo, how sure it was, how far heard beats sit from the chart, the
// speaker delay it used). Only numbers, the song id and the YouTube video id: never sound or anything typed.
// The last 400 lines are kept in app/cache/play-debug.log and shown at /admin/play-debug.php.
require_once __DIR__ . '/../app/config.php';
header('Content-Type: application/json');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{"ok":false}'); }
$in = json_decode((string)file_get_contents('php://input', false, null, 0, 4096), true);
if (!is_array($in)) { http_response_code(400); exit('{"ok":false}'); }
$num = fn($k, $lo, $hi) => isset($in[$k]) && is_numeric($in[$k]) ? max($lo, min($hi, round((float)$in[$k], 3))) : null;
$row = [
  'at' => gmdate('c'),
  'song' => preg_match('/^[\w-]{1,60}$/', (string)($in['song'] ?? '')) ? $in['song'] : '',
  'vid' => preg_match('/^[\w-]{11}$/', (string)($in['vid'] ?? '')) ? $in['vid'] : '',
  'vt' => $num('vt', 0, 36000), 'bpm' => $num('bpm', 0, 400), 'step' => $num('step', 0, 4), 'tr' => $num('tr', 0, 11),
  'margin' => $num('margin', -1, 2), 'score' => $num('score', -1, 3), 'err_ms' => $num('err', -5000, 5000),
  'lat_ms' => $num('lat', 0, 2000), 'lat_how' => ($in['how'] ?? '') === 'measured' ? 'measured' : 'estimated',
  'locked' => !empty($in['locked']), 'skip' => !empty($in['skip']), 'pins' => $num('pins', 0, 100000), 'rate' => $num('rate', 0, 4),
];
$dir = __DIR__ . '/../app/cache';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$f = $dir . '/play-debug.log';
$lines = is_file($f) ? file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : [];
$lines[] = json_encode($row, JSON_UNESCAPED_SLASHES);
@file_put_contents($f, implode("\n", array_slice($lines, -400)) . "\n", LOCK_EX);
echo '{"ok":true}';
