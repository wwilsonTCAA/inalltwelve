<?php
// The lesson book for the fretboard map's Lesson book tab (chord-map/book.js).
// GET: the signed-in student's published pages, newest first. ?v=1 returns only a version stamp, for the 30-second check.
// POST JSON {do:'seen', id} marks a page read; {do:'check', id, module, done} ticks a practice item;
// {do:'add', title, date, modules, to?} saves the student's own lesson (or adds to one); {do:'delete', id} removes their own.
// Viewing as a student (admin) can read; the POST guard in app/bootstrap.php refuses writes while viewing as.
require __DIR__ . '/../app/bootstrap.php';
require __DIR__ . '/../app/lessons.php';
header('Content-Type: application/json');
header('Cache-Control: private, no-store');
$u = current_user();
if (!has_lessons($u)) { http_response_code(403); exit('{"ok":false}'); }
$sid = (int)$u['id'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
  $host = strtolower(preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? ''));
  if ($origin !== '' && strtolower((string)parse_url($origin, PHP_URL_HOST)) !== $host) { http_response_code(403); exit('{"ok":false}'); }
  $in = json_decode((string)file_get_contents('php://input', false, null, 0, 60000), true);
  if (!is_array($in)) { http_response_code(400); exit('{"ok":false}'); }
  lessons_table();
  // a student keeps their own lesson ("Save to Lessons" in Songs): a new page, or modules added to one of their own pages
  if (($in['do'] ?? '') === 'add') {
    $mods = clean_modules($in['modules'] ?? []);
    if (!$mods) { http_response_code(400); exit('{"ok":false}'); }
    $to = (int)($in['to'] ?? 0);
    if ($to) {
      $own = db()->prepare("SELECT body FROM lessons WHERE id = ? AND teacher_id = ? AND student_id = ?");
      $own->execute([$to, $sid, $sid]);
      $body = $own->fetchColumn();
      if ($body === false) { http_response_code(404); exit('{"ok":false}'); }
      $all = clean_modules(array_merge(json_decode($body, true) ?: [], $mods));
      db()->prepare('UPDATE lessons SET body = ?, updated_at = NOW() WHERE id = ?')->execute([json_encode($all, JSON_UNESCAPED_UNICODE), $to]);
      exit(json_encode(['ok' => true, 'id' => $to]));
    }
    $title = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($in['title'] ?? ''))), 0, 120) ?: 'My lesson';
    db()->prepare("INSERT INTO lessons (teacher_id, student_id, title, lesson_date, body, status, published_at, seen_at) VALUES (?, ?, ?, ?, ?, 'published', NOW(), NOW())")
      ->execute([$sid, $sid, $title, clean_date($in['date'] ?? '') ?? date('Y-m-d'), json_encode($mods, JSON_UNESCAPED_UNICODE)]);
    exit(json_encode(['ok' => true, 'id' => (int)db()->lastInsertId()]));
  }
  if (($in['do'] ?? '') === 'delete') {
    $del = db()->prepare('DELETE FROM lessons WHERE id = ? AND teacher_id = ? AND student_id = ?');
    $del->execute([(int)($in['id'] ?? 0), $sid, $sid]);
    if ($del->rowCount()) db()->prepare('DELETE FROM lesson_checks WHERE lesson_id = ?')->execute([(int)($in['id'] ?? 0)]);
    exit('{"ok":true}');
  }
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
if ($_SERVER['REQUEST_METHOD'] === 'GET' && empty($_GET['v'])) seed_test_lesson($u);
$st = db()->prepare("SELECT COUNT(*) n, MAX(GREATEST(COALESCE(updated_at, 0), COALESCE(published_at, 0))) v FROM lessons WHERE student_id = ? AND status = 'published'");
$st->execute([$sid]);
$v = $st->fetch();
$stamp = $v['n'] . '-' . $v['v'];
if (!empty($_GET['v'])) exit(json_encode(['v' => $stamp]));
echo json_encode(['v' => $stamp, 'pages' => student_book($sid), 'songs' => (object)songbook_titles()], JSON_UNESCAPED_UNICODE);
