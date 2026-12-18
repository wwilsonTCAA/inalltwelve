<?php
// The lesson book for the fretboard map's Lesson book tab (chord-map/book.js).
// GET: the signed-in student's published pages, newest first. ?v=1 returns only a version stamp, for the 30-second check.
// POST JSON {do:'seen', id} marks a page read; {do:'check', id, module, done} ticks a practice item.
// Viewing as a student (admin) can read; the POST guard in app/bootstrap.php refuses writes while viewing as.
require __DIR__ . '/../app/bootstrap.php';
require __DIR__ . '/../app/lessons.php';
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
$u = current_user();
if (!$u || !is_approved($u) || ($u['role'] ?? '') !== 'student' || is_admin($u)) { http_response_code(403); exit('{"ok":false}'); }
$sid = (int)$u['id'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
  if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== $host) { http_response_code(403); exit('{"ok":false}'); }
  $in = json_decode((string)file_get_contents('php://input', false, null, 0, 2000), true);
  if (!is_array($in)) { http_response_code(400); exit('{"ok":false}'); }
  lessons_table();
  $id = (int)($in['id'] ?? 0);
  $own = db()->prepare("SELECT body FROM lessons WHERE id = ? AND student_id = ? AND status = 'published'");
  $own->execute([$id, $sid]);
  $body = $own->fetchColumn();
  if ($body === false) { http_response_code(404); exit('{"ok":false}'); }
  if (($in['do'] ?? '') === 'seen') {
    db()->prepare('UPDATE lessons SET seen_at = NOW() WHERE id = ?')->execute([$id]);
  } elseif (($in['do'] ?? '') === 'check') {
    $mid = (string)($in['module'] ?? '');
    $ok = false;
    foreach (json_decode($body, true) ?: [] as $m) if (($m['id'] ?? '') === $mid && ($m['type'] ?? '') === 'practice') $ok = true;
    if (!$ok) { http_response_code(400); exit('{"ok":false}'); }
    if (!empty($in['done'])) db()->prepare('INSERT IGNORE INTO lesson_checks (lesson_id, module_id, student_id) VALUES (?, ?, ?)')->execute([$id, $mid, $sid]);
    else db()->prepare('DELETE FROM lesson_checks WHERE lesson_id = ? AND module_id = ?')->execute([$id, $mid]);
  }
  exit('{"ok":true}');
}

lessons_table();
$st = db()->prepare("SELECT COUNT(*) n, MAX(GREATEST(COALESCE(updated_at, 0), COALESCE(published_at, 0))) v FROM lessons WHERE student_id = ? AND status = 'published'");
$st->execute([$sid]);
$v = $st->fetch();
$stamp = $v['n'] . '-' . $v['v'];
if (!empty($_GET['v'])) exit(json_encode(['v' => $stamp]));
echo json_encode(['v' => $stamp, 'pages' => student_book($sid), 'songs' => (object)songbook_titles()], JSON_UNESCAPED_UNICODE);
