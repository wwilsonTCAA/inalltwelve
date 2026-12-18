<?php
// Reads a photo of a chord chart and returns it as a changes-only chart for the review screen in
// chord-map/app.html. The photo goes to the Claude API (Claude Haiku 5.5 by default) and is not kept;
// only a usage line (who, when, tokens) is stored, for the limits below. Plan: docs/CHART-PHOTO-PLAN.md.
//
// Settings in app/config.local.php (see config.local.example.php):
//   anthropic_api_key        pay-as-you-go key from the Claude Console; empty = photo import is off
//   chart_photo_daily_limit  photos per member per day (default 30)
//   chart_photo_monthly_cap  photos for the whole site per calendar month (default 3000, about $3 with Haiku)
require __DIR__ . '/../app/bootstrap.php';
header('Content-Type: application/json');
header('Cache-Control: no-store');

function out(int $code, array $body): never { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_UNICODE); exit; }
// a PHP crash still answers in JSON, so the page can say what happened
register_shutdown_function(function () {
  $e = error_get_last();
  if (!$e || !in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true) || headers_sent()) return;
  error_log('chart-photo fatal: ' . $e['message'] . ' line ' . $e['line']);
  http_response_code(500); header('Content-Type: application/json');
  echo json_encode(['ok' => false, 'error' => 'server']);
});

if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(405, ['ok' => false, 'error' => 'method']);
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== $host) out(403, ['ok' => false, 'error' => 'origin']);

// Each photo costs a little money, so only approved logins can use it, even while the site is open.
$u = current_user();
if (!$u || !is_approved($u)) out(401, ['ok' => false, 'error' => 'login']);
if (ANTHROPIC_API_KEY === '') out(503, ['ok' => false, 'error' => 'off']);

$in = json_decode((string)file_get_contents('php://input', false, null, 0, 6 * 1024 * 1024), true);
if (!is_array($in)) out(400, ['ok' => false, 'error' => 'bad']);
$media = in_array($in['type'] ?? '', ['image/jpeg', 'image/png', 'image/webp'], true) ? $in['type'] : 'image/jpeg';
$img = preg_replace('/^data:[^,]*,/', '', (string)($in['image'] ?? ''));
if ($img === '' || strlen($img) > 5 * 1024 * 1024 || !preg_match('/^[A-Za-z0-9+\/=]+$/', $img)) out(400, ['ok' => false, 'error' => 'image']);
$strong = !empty($in['strong']);
$model = $strong ? 'claude-sonnet-5-5' : 'claude-haiku-5-5';

try {
  chart_reads_table();
  $st = db()->prepare('SELECT COUNT(*) FROM chart_reads WHERE user_id = ? AND created_at >= CURDATE()');
  $st->execute([$u['id']]);
  if (!is_admin($u) && (int)$st->fetchColumn() >= CHART_PHOTO_DAILY) out(429, ['ok' => false, 'error' => 'daily']);
  $st = db()->query("SELECT COUNT(*) FROM chart_reads WHERE created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')");
  if ((int)$st->fetchColumn() >= CHART_PHOTO_MONTHLY) out(429, ['ok' => false, 'error' => 'monthly']);
} catch (Throwable $e) {
  error_log('chart-photo db: ' . $e->getMessage());
  out(500, ['ok' => false, 'error' => 'server'] + (is_admin($u) ? ['detail' => 'database: ' . $e->getMessage()] : []));
}

$system = <<<'TXT'
You read photos of chord charts for guitar players: handwritten charts, printed lead sheets, fake-book pages, whiteboards, screenshots. Return the chord changes as structured data.

Chord spelling (use exactly these forms):
- Root A-G with b or # (Bb, F#). Major triad: just the root (C). Minor: C-. Major 7: C^7. Major 9: C^9. Minor 7: C-7. Minor 6: C-6. Minor-major 7: C-^7. Dominant: C7, C9, C13, C7b9, C7#9, C7#11, C7b13, C7alt. Half-diminished: Ch7. Diminished 7: Co7. Diminished triad: Co. Augmented: C+. 7#5: C7#5. Sixth: C6, C69. Suspended: Csus, C7sus. Add 9: Cadd9. Slash chords: C/E.
- Translate other spellings: maj7, M7, triangle -> ^7; m, min, mi -> -; m7b5, o-slash -> h7; dim7, circle 7 -> o7.
- N.C. (no chord) -> n.

Bars:
- One entry per bar, in the order the chart is read, left to right, top to bottom.
- A bar's chords go in one string separated by spaces, e.g. "D-7 G7". A bar with one chord is just that chord.
- Write out repeat signs and endings so the bars play in order once through the form: a repeated section is written twice, first ending then second ending. A % (repeat-the-last-bar) bar repeats the previous bar's chords.
- Use the rehearsal letters you see (A, B, C, Intro, Verse, Chorus) as sections; if there are none, use one section named A.
- Ignore melody notes, rhythm slashes, lyrics and performance notes. Never copy lyrics or melody.
- Mark a bar unsure when you had to guess (smudged, cut off, ambiguous handwriting).

Other fields:
- key: the key the chart is in, as a root plus - for minor (Bb, G-). If not written, infer it from the changes.
- time: the time signature (4/4 unless the chart says otherwise).
- style: a short style word if written or obvious (Medium Swing, Bossa Nova, Ballad, Jazz Waltz, Funk, Even 8ths, Rock); else Medium Swing.
- bpm: a tempo only if written; else 0.
- title and composer: as written; empty string if not shown.
- printed_source: true if the page looks like it comes from a published book or sheet music (a publisher name, a copyright line, typeset page layout such as The Real Book).
- not_a_chart: true, with no sections, if the photo has no chord chart in it.
- notes: one short sentence about anything the player should check, or empty.
TXT;

$bar = ['type' => 'object', 'additionalProperties' => false, 'required' => ['chords', 'unsure'],
  'properties' => ['chords' => ['type' => 'string'], 'unsure' => ['type' => 'boolean']]];
$schema = ['type' => 'object', 'additionalProperties' => false,
  'required' => ['title', 'composer', 'key', 'time', 'style', 'bpm', 'printed_source', 'not_a_chart', 'notes', 'sections'],
  'properties' => [
    'title' => ['type' => 'string'], 'composer' => ['type' => 'string'], 'key' => ['type' => 'string'],
    'time' => ['type' => 'string', 'enum' => ['4/4', '3/4', '6/8', '5/4', '12/8', '2/4']],
    'style' => ['type' => 'string'], 'bpm' => ['type' => 'integer'],
    'printed_source' => ['type' => 'boolean'], 'not_a_chart' => ['type' => 'boolean'], 'notes' => ['type' => 'string'],
    'sections' => ['type' => 'array', 'items' => ['type' => 'object', 'additionalProperties' => false, 'required' => ['mark', 'bars'],
      'properties' => ['mark' => ['type' => 'string'], 'bars' => ['type' => 'array', 'items' => $bar]]]],
  ]];

$req = [
  'model' => $model,
  'max_tokens' => 16000,
  'system' => $system,
  'output_config' => ['format' => ['type' => 'json_schema', 'schema' => $schema]],
  'messages' => [['role' => 'user', 'content' => [
    ['type' => 'image', 'source' => ['type' => 'base64', 'media_type' => $media, 'data' => $img]],
    ['type' => 'text', 'text' => 'Read the chord chart in this photo.'],
  ]]],
];
$headers = ['Content-Type: application/json', 'x-api-key: ' . ANTHROPIC_API_KEY, 'anthropic-version: 2026-10-21'];
if ($strong) {
  // on a refusal, the API retries on the model it picks for that kind of refusal
  $req['fallbacks'] = 'default';
  $headers[] = 'anthropic-beta: server-side-fallback-2026-07-01';
}

$t0 = microtime(true);
$ch = curl_init(ANTHROPIC_API_URL);
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true, CURLOPT_POST => true, CURLOPT_HTTPHEADER => $headers,
  CURLOPT_POSTFIELDS => json_encode($req, JSON_UNESCAPED_SLASHES), CURLOPT_TIMEOUT => 90, CURLOPT_CONNECTTIMEOUT => 10,
]);
$body = curl_exec($ch);
$code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
$ms = (int)round((microtime(true) - $t0) * 1000);
$res = json_decode((string)$body, true);

$usage = is_array($res['usage'] ?? null) ? $res['usage'] : [];
$log = function (bool $ok, string $why = '') use ($u, $model, $usage, $ms) {
  $why = mb_substr($why, 0, 250);
  try {
    db()->prepare('INSERT INTO chart_reads (user_id, model, ok, why, in_tokens, out_tokens, ms) VALUES (?, ?, ?, ?, ?, ?, ?)')
      ->execute([$u['id'], $model, $ok ? 1 : 0, $why ?: null, (int)($usage['input_tokens'] ?? 0), (int)($usage['output_tokens'] ?? 0), $ms]);
  } catch (Throwable $e) { error_log('chart-photo log: ' . $e->getMessage()); }
};

if ($code !== 200 || !is_array($res)) {
  error_log('chart-photo api ' . $code . ': ' . substr((string)$body, 0, 500));
  $apiErr = is_array($res['error'] ?? null) ? trim(($res['error']['type'] ?? '') . ': ' . ($res['error']['message'] ?? '')) : '';
  if ($code === 0) $apiErr = 'no connection to the Claude API';
  $why = 'http ' . $code . ($apiErr !== '' ? ' ' . $apiErr : '');
  $log(false, $why);
  $err = $code === 429 || $code === 529 ? 'busy' : ($code === 401 || $code === 403 ? 'key' : (stripos($apiErr, 'credit') !== false ? 'credit' : 'reader'));
  out(502, ['ok' => false, 'error' => $err] + (is_admin($u) ? ['detail' => $why] : []));
}
$stop = $res['stop_reason'] ?? '';
if ($stop === 'refusal' || $stop === 'max_tokens') { $log(false, $stop); out(502, ['ok' => false, 'error' => $stop] + (is_admin($u) ? ['detail' => 'stop_reason ' . $stop] : [])); }
$text = '';
foreach (($res['content'] ?? []) as $b) if (($b['type'] ?? '') === 'text') $text .= $b['text'];
$chart = json_decode($text, true);
if (!is_array($chart) || !isset($chart['sections']) || !is_array($chart['sections'])) { $why = 'parse: ' . mb_substr($text, 0, 200); $log(false, $why); out(502, ['ok' => false, 'error' => 'reader'] + (is_admin($u) ? ['detail' => $why] : [])); }

// keep only what the review screen uses, with sane sizes
$s = fn($v, int $n) => mb_substr(trim((string)$v), 0, $n);
$clean = [
  'title' => $s($chart['title'] ?? '', 120), 'composer' => $s($chart['composer'] ?? '', 120), 'key' => $s($chart['key'] ?? '', 6),
  'time' => $s($chart['time'] ?? '4/4', 5), 'style' => $s($chart['style'] ?? '', 40), 'bpm' => max(0, min(400, (int)($chart['bpm'] ?? 0))),
  'printed_source' => !empty($chart['printed_source']), 'not_a_chart' => !empty($chart['not_a_chart']), 'notes' => $s($chart['notes'] ?? '', 300),
  'sections' => [],
];
foreach (array_slice($chart['sections'], 0, 24) as $sec) {
  if (!is_array($sec)) continue;
  $bars = [];
  foreach (array_slice((array)($sec['bars'] ?? []), 0, 128) as $b) if (is_array($b)) $bars[] = ['chords' => $s($b['chords'] ?? '', 80), 'unsure' => !empty($b['unsure'])];
  if ($bars) $clean['sections'][] = ['mark' => $s($sec['mark'] ?? 'A', 20), 'bars' => $bars];
}
$log(true);
out(200, ['ok' => true, 'model' => $model, 'chart' => $clean]);
