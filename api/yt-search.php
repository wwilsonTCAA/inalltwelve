<?php
// Finds YouTube recordings of a song for "Play along with a recording" in chord-map/app.html, so students pick a
// video from a list instead of copying links. Uses the YouTube Data API (search.list, embeddable videos only).
// Answers are cached on the server for a week (YouTube allows up to 30 days), which keeps us well inside the
// free 100 searches a day. Plan: docs/PLAY-ALONG-PLAN.md.
//
// Setting in app/config.local.php: youtube_api_key (a Google Cloud API key with the YouTube Data API v3 on).
// Empty = off; the page then offers "Paste the link" and "Find it on YouTube" instead.
require_once __DIR__ . '/../app/config.php';
header('Content-Type: application/json');
header('Cache-Control: no-store');
function out(int $code, array $body): never { http_response_code($code); echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }

if (YOUTUBE_API_KEY === '') out(503, ['ok' => false, 'error' => 'off']);
$q = trim(preg_replace('/\s+/u', ' ', (string)($_GET['q'] ?? '')));
if ($q === '' || mb_strlen($q) > 120) out(400, ['ok' => false, 'error' => 'q']);

$dir = __DIR__ . '/../app/cache/yt';
if (!is_dir($dir)) @mkdir($dir, 0700, true);
$file = $dir . '/' . sha1(mb_strtolower($q)) . '.json';
if (is_file($file) && filemtime($file) > time() - 7 * 86400) {
  $items = json_decode((string)file_get_contents($file), true);
  if (is_array($items)) out(200, ['ok' => true, 'items' => $items, 'cached' => true]);
}

// a light brake per visitor, so one page can't spend the day's searches
$ipf = $dir . '/ip-' . sha1(($_SERVER['REMOTE_ADDR'] ?? '') . date('Y-m-d')) . '.n';
$n = is_file($ipf) ? (int)file_get_contents($ipf) : 0;
if ($n >= 25) out(429, ['ok' => false, 'error' => 'limit']);
@file_put_contents($ipf, (string)($n + 1));

$url = 'https://www.googleapis.com/youtube/v3/search?' . http_build_query([
  'part' => 'snippet', 'type' => 'video', 'videoEmbeddable' => 'true', 'safeSearch' => 'moderate',
  'maxResults' => 8, 'q' => $q, 'key' => YOUTUBE_API_KEY,
]);
$ch = curl_init($url);
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8,
  CURLOPT_HTTPHEADER => ['Referer: ' . SITE_URL . '/']]);
$body = curl_exec($ch);
$code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);
$j = json_decode((string)$body, true);
if ($code !== 200 || !is_array($j) || !isset($j['items'])) {
  error_log('yt-search: HTTP ' . $code . ' ' . substr((string)$body, 0, 300));
  // Google's short reason (like API_KEY_HTTP_REFERRER_BLOCKED or quotaExceeded), to tell a bad key from a busy day.
  // Sent with 200: the edge cache swaps any 5xx body for its own error page.
  $why = (string)($j['error']['details'][0]['reason'] ?? $j['error']['errors'][0]['reason'] ?? ($code ? 'http_' . $code : 'no_answer'));
  out(200, ['ok' => false, 'error' => 'youtube', 'why' => preg_replace('/[^\w.-]/', '', substr($why, 0, 60))]);
}
$items = [];
foreach ($j['items'] as $it) {
  $id = $it['id']['videoId'] ?? '';
  if (!preg_match('/^[\w-]{11}$/', $id)) continue;
  $sn = $it['snippet'] ?? [];
  $items[] = [
    'id' => $id,
    'title' => html_entity_decode((string)($sn['title'] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'),
    'channel' => html_entity_decode((string)($sn['channelTitle'] ?? ''), ENT_QUOTES | ENT_HTML5, 'UTF-8'),
    'thumb' => (string)($sn['thumbnails']['medium']['url'] ?? ('https://i.ytimg.com/vi/' . $id . '/mqdefault.jpg')),
  ];
}
@file_put_contents($file, json_encode($items, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
// tidy cache files older than 30 days now and then
if (random_int(1, 50) === 1) foreach (glob($dir . '/*') ?: [] as $f) if (filemtime($f) < time() - 30 * 86400) @unlink($f);
out(200, ['ok' => true, 'items' => $items]);
