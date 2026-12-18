<?php
// Records a voice or typed command the fretboard map didn't understand (or that the player undid right away),
// so the command rules can be taught new phrases. Words only: no audio, no IP address.
// Called by chord-map/app.html with a small JSON body. See docs/VOICE-PLAN.md, "Missed commands".
require __DIR__ . '/../app/bootstrap.php';
header('Content-Type: application/json');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{"ok":false}'); }

// same-site only: browsers send Origin on POSTs from pages
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== $host) { http_response_code(403); exit('{"ok":false}'); }

$in = json_decode((string)file_get_contents('php://input', false, null, 0, 8192), true);
if (!is_array($in)) { http_response_code(400); exit('{"ok":false}'); }

$clip = fn($v, int $n) => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$v)), 0, $n);
$text = $clip($in['text'] ?? '', 300);
if ($text === '') { http_response_code(400); exit('{"ok":false}'); }
$how = in_array($in['how'] ?? '', ['voice', 'typed'], true) ? $in['how'] : 'typed';
$kind = in_array($in['kind'] ?? '', ['missed', 'partial', 'undone'], true) ? $in['kind'] : 'missed';
$alts = array_values(array_filter(array_map(fn($a) => $clip($a, 300), array_slice((array)($in['alts'] ?? []), 0, 4)), fn($a) => $a !== '' && $a !== $text));
$did = $clip(implode(',', array_slice((array)($in['did'] ?? []), 0, 8)), 120);
$ctx = $clip($in['ctx'] ?? '', 60);
$norm = $clip(preg_replace('/[^a-z0-9#\s]/', ' ', mb_strtolower($text)), 300);

// at most 60 a session per hour, so a stuck microphone can't flood the table
$now = time();
$_SESSION['vm'] = array_values(array_filter($_SESSION['vm'] ?? [], fn($t) => $t > $now - 3600));
if (count($_SESSION['vm']) >= 60) { http_response_code(429); exit('{"ok":false}'); }
$_SESSION['vm'][] = $now;

$u = current_user();
try {
  voice_misses_table();
  db()->prepare('INSERT INTO voice_misses (text, norm, alts, how, kind, did, ctx, user_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    ->execute([$text, $norm, $alts ? json_encode($alts, JSON_UNESCAPED_UNICODE) : null, $how, $kind, $did ?: null, $ctx ?: null, $u['id'] ?? null]);
} catch (Throwable $e) {
  error_log('voice-miss: ' . $e->getMessage());
  http_response_code(500); exit('{"ok":false}');
}
echo '{"ok":true}';
