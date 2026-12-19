<?php
// Lesson book: pages a teacher writes for one student (lesson.php), shown to the student as a
// "Lesson book" tab in the fretboard map (chord-map/book.js, api/lessons.php). Plan: docs/INSTRUCTOR-PLAN.md.
// A page is a title plus a list of modules stored as JSON. Each module type has its own edit form in
// lesson.php and its own student view in book.js, so adding a type means adding it in those two places and here.

const LESSON_MODULES = [
  'note'     => 'Notes',
  'chords'   => 'Chords',
  'voicings' => 'Voicings',
  'changes'  => 'Changes',
  'tune'     => 'Tune',
  'practice' => 'Practice item',
  'video'    => 'Video or link',
  'lick'     => 'Lick or arpeggio',
];

// What the numbers on a grip diagram show: scale degrees (default), finger numbers, or both.
const LESSON_GRIP_LABELS = ['degrees', 'fingers', 'both'];

function lessons_table(): void {
  static $done = false;
  if ($done) return;
  $done = true;
  teacher_students_table();
  // created on first use; the same statements are in app/schema.sql
  db()->exec("CREATE TABLE IF NOT EXISTS lessons (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    teacher_id INT UNSIGNED NOT NULL,
    student_id INT UNSIGNED NOT NULL,
    title VARCHAR(120) NOT NULL,
    body MEDIUMTEXT NOT NULL,
    status VARCHAR(12) NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL,
    published_at TIMESTAMP NULL,
    seen_at TIMESTAMP NULL,
    INDEX (student_id, status),
    INDEX (teacher_id, student_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  db()->exec("CREATE TABLE IF NOT EXISTS lesson_checks (
    lesson_id INT UNSIGNED NOT NULL,
    module_id VARCHAR(16) NOT NULL,
    student_id INT UNSIGNED NOT NULL,
    done_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (lesson_id, module_id),
    INDEX (student_id, done_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  // the day of the lesson itself (Dec 19, 2026); added on first use to tables made before
  if (!db()->query("SHOW COLUMNS FROM lessons LIKE 'lesson_date'")->fetch()) try {
    db()->exec('ALTER TABLE lessons ADD COLUMN lesson_date DATE NULL AFTER title');
  } catch (Throwable $e) { error_log('lessons lesson_date: ' . $e->getMessage()); }
}
// A lesson written by the student for themselves (their teacher isn't on the site): teacher_id is the student's own id.
function is_own_lesson(array $l): bool { return (int)$l['teacher_id'] === (int)$l['student_id']; }
// Who has a Lessons tab: any approved, logged-in account that isn't a teacher (students, and admins, who learn too).
function has_lessons(?array $u): bool {
  return $u && is_approved($u) && (is_admin($u) || ($u['role'] ?? '') !== 'teacher');
}
function clean_date($d): ?string {
  $d = (string)$d;
  return preg_match('/^\d{4}-\d{2}-\d{2}$/', $d) && strtotime($d) ? $d : null;
}

// The built-in songbook titles (chord-map/songbook.js), for the Tune module's picker. Ids match book ids in app.html.
function songbook_titles(): array {
  static $out = null;
  if ($out !== null) return $out;
  $out = [];
  $src = @file_get_contents(__DIR__ . '/../chord-map/songbook.js') ?: '';
  if (preg_match_all("/\\{title:'((?:[^'\\\\]|\\\\.)+)'/", $src, $m)) {
    foreach ($m[1] as $t) {
      $t = stripslashes($t);
      $id = 'bk-' . trim(preg_replace('/[^a-z0-9]+/', '-', strtolower($t)), '-');
      $out[$id] = $t;
    }
  }
  return $out;
}

// The built-in licks and arpeggios (chord-map/licks.js), for the Lick module's picker: id => title.
function lick_titles(): array {
  static $out = null;
  if ($out !== null) return $out;
  $out = [];
  $src = @file_get_contents(__DIR__ . '/../chord-map/licks.js') ?: '';
  if (preg_match_all("/\\{id:'([a-z0-9-]+)',title:'((?:[^'\\\\]|\\\\.)+)'/", $src, $m, PREG_SET_ORDER)) {
    foreach ($m as $x) $out[$x[1]] = stripslashes($x[2]);
  }
  return $out;
}

// Cleans the modules sent by the editor: known types only, known fields only, trimmed and capped.
function clean_modules($in): array {
  $clip = fn($v, int $n) => mb_substr(trim(str_replace("\r", '', (string)$v)), 0, $n);
  $line = fn($v, int $n) => mb_substr(trim(preg_replace('/\s+/u', ' ', (string)$v)), 0, $n);
  $out = [];
  foreach (array_slice(is_array($in) ? $in : [], 0, 40) as $m) {
    if (!is_array($m) || !isset(LESSON_MODULES[$m['type'] ?? ''])) continue;
    $id = preg_match('/^[a-z0-9]{4,16}$/', (string)($m['id'] ?? '')) ? $m['id'] : bin2hex(random_bytes(4));
    $c = ['id' => $id, 'type' => $m['type'], 'heading' => $line($m['heading'] ?? '', 80)];
    switch ($m['type']) {
      case 'note':     $c['text'] = $clip($m['text'] ?? '', 4000); break;
      case 'chords':   $c['chords'] = $line($m['chords'] ?? '', 400); break;
      case 'voicings':
        $c['grips'] = $clip($m['grips'] ?? '', 1200); $c['text'] = $clip($m['text'] ?? '', 1000);
        $c['show'] = in_array($m['show'] ?? '', LESSON_GRIP_LABELS, true) ? $m['show'] : 'degrees'; break;
      case 'changes':
        $c['key'] = $line($m['key'] ?? '', 4); $c['style'] = $line($m['style'] ?? '', 30);
        $c['bpm'] = max(0, min(400, (int)($m['bpm'] ?? 0))); $c['chart'] = $clip($m['chart'] ?? '', 3000);
        // optional grips to play the changes with (same format as Voicings), and a note
        $c['grips'] = $clip($m['grips'] ?? '', 1200); $c['text'] = $clip($m['text'] ?? '', 1000);
        $c['show'] = in_array($m['show'] ?? '', LESSON_GRIP_LABELS, true) ? $m['show'] : 'degrees'; break;
      case 'tune':
        $song = (string)($m['song'] ?? '');
        $c['song'] = isset(songbook_titles()[$song]) ? $song : '';
        $c['link'] = preg_match('#^irealb(ook)?://#', trim((string)($m['link'] ?? ''))) ? mb_substr(trim((string)$m['link']), 0, 20000) : '';
        $c['bpm'] = max(0, min(400, (int)($m['bpm'] ?? 0))); $c['text'] = $clip($m['text'] ?? '', 1000);
        // grips for the tune's chords, one per line, "Bb13: 6 x 6 7 x x" (frets low E to high e), like the Voicings module
        $c['grips'] = $clip($m['grips'] ?? '', 1200);
        $c['title'] = $line($m['title'] ?? '', 120);
        $c['key'] = $line($m['key'] ?? '', 4);
        $c['show'] = in_array($m['show'] ?? '', LESSON_GRIP_LABELS, true) ? $m['show'] : 'degrees'; break;
      case 'practice':
        $c['task'] = $clip($m['task'] ?? '', 500); $c['minutes'] = max(0, min(240, (int)($m['minutes'] ?? 0)));
        $c['bpm'] = max(0, min(400, (int)($m['bpm'] ?? 0))); break;
      case 'video':
        $url = trim((string)($m['url'] ?? ''));
        $c['url'] = preg_match('#^https://#i', $url) ? mb_substr($url, 0, 500) : '';
        $c['text'] = $clip($m['text'] ?? '', 1000); break;
      case 'lick':
        $lick = (string)($m['lick'] ?? '');
        $c['lick'] = isset(lick_titles()[$lick]) ? $lick : '';
        $c['key'] = preg_match('/^[A-G][b#]?m?$/', trim((string)($m['key'] ?? ''))) ? trim((string)$m['key']) : '';
        $c['bpm'] = max(0, min(400, (int)($m['bpm'] ?? 0))); $c['text'] = $clip($m['text'] ?? '', 1000); break;
    }
    $out[] = $c;
  }
  return $out;
}

// The lesson book pages a student can see, newest first, with which practice items they ticked.
function student_book(int $student_id): array {
  lessons_table();
  $st = db()->prepare("SELECT l.id, l.teacher_id, l.student_id, l.title, l.lesson_date, l.body, l.published_at, l.updated_at, l.seen_at,
      COALESCE(u.display_name, u.email) teacher
    FROM lessons l JOIN users u ON u.id = l.teacher_id
    LEFT JOIN teacher_students ts ON ts.teacher_id = l.teacher_id AND ts.student_id = l.student_id
    WHERE l.student_id = ? AND l.status = 'published' AND (l.teacher_id = l.student_id OR ts.teacher_id IS NOT NULL)
    ORDER BY COALESCE(l.lesson_date, DATE(l.published_at)) DESC, l.id DESC LIMIT 300");
  $st->execute([$student_id]);
  $rows = $st->fetchAll();
  $checks = [];
  if ($rows) {
    $ck = db()->prepare('SELECT lesson_id, module_id, done_at FROM lesson_checks WHERE student_id = ?');
    $ck->execute([$student_id]);
    foreach ($ck as $r) $checks[$r['lesson_id']][$r['module_id']] = $r['done_at'];
  }
  return array_map(fn($r) => [
    'id' => (int)$r['id'], 'own' => is_own_lesson($r), 'teacher' => is_own_lesson($r) ? 'Added by you' : $r['teacher'],
    'teacher_id' => (int)$r['teacher_id'], 'title' => $r['title'],
    'date' => $r['lesson_date'] ?: $r['published_at'], 'updated' => $r['updated_at'],
    'new' => !is_own_lesson($r) && (!$r['seen_at'] || ($r['updated_at'] && $r['updated_at'] > $r['seen_at'])),
    'modules' => json_decode($r['body'], true) ?: [], 'done' => (object)($checks[$r['id']] ?? []),
  ], $rows);
}

// Practice items a student ticked between two dates (inclusive, like practice_summary), for the teacher's "Since last lesson" panel.
function lesson_checks_between(int $student_id, string $from, string $to): array {
  lessons_table();
  $st = db()->prepare('SELECT c.lesson_id, c.module_id, c.done_at, l.title, l.body FROM lesson_checks c JOIN lessons l ON l.id = c.lesson_id
    WHERE c.student_id = ? AND c.done_at >= ? AND c.done_at < DATE_ADD(?, INTERVAL 1 DAY) ORDER BY c.done_at DESC LIMIT 100');
  $st->execute([$student_id, $from, $to]);
  $out = [];
  foreach ($st as $r) {
    $task = '';
    foreach (json_decode($r['body'], true) ?: [] as $m) if (($m['id'] ?? '') === $r['module_id']) $task = $m['task'] ?? '';
    $out[] = ['lesson' => $r['title'], 'task' => $task, 'at' => $r['done_at']];
  }
  return $out;
}

// The test student's first lesson, so an admin working as the test student sees a real one: Will's Dec 16 lesson
// (jazz blues in Bb: shells, rootless 9ths and 13ths from his teacher's sheet, and Tenor Madness with the 13th/9th grips).
// Written as from the test teacher. Added once per title: if it's deleted it comes back on the next visit, edit it instead.
function seed_test_lesson(array $student): void {
  if (!is_test_account($student) || ($student['role'] ?? '') !== 'student') return;
  $t = test_account('teacher'); if (!$t) return;
  lessons_table();
  $title = 'Jazz blues in B♭: shells, 9ths and 13ths';
  $has = db()->prepare('SELECT 1 FROM lessons WHERE student_id = ? AND title = ?'); $has->execute([$student['id'], $title]);
  if ($has->fetchColumn()) return;
  $mods = [
    ['id' => 'tl1note', 'type' => 'note', 'heading' => 'This lesson',
     'text' => "Jazz blues in B♭. Learn every voicing by its scale degrees, not just its shape: say each degree out loud as you play it.\nStart with the shells (R, 3, ♭7), then the rootless 9ths and 13ths. On those, the dashed R is the root you don't play; use it to find the shape.\nThen play along to Tenor Madness with the 13th and 9th grips."],
    ['id' => 'tl1shel', 'type' => 'voicings', 'heading' => 'Shell voicings: root, 3 and ♭7', 'show' => 'degrees',
     'grips' => "Bb7: 6 x 6 7 x x\nEb7: x 6 5 6 x x\nF7: x 8 7 8 x x"],
    ['id' => 'tl1nine', 'type' => 'voicings', 'heading' => '9th chords (rootless)', 'show' => 'degrees',
     'grips' => "Bb9: x 5 6 5 6 x (E6)\nEb9: x 10 11 10 11 x (E11)\nF9: x 12 13 12 13 x (E13)"],
    ['id' => 'tl1thir', 'type' => 'voicings', 'heading' => '13th chords', 'show' => 'degrees',
     'grips' => "Eb13: x 4 5 5 4 x (A6)\nF13: x 6 7 7 6 x (A8)\nBb13: x 11 12 12 11 x (A13)"],
    ['id' => 'tl1tune', 'type' => 'changes', 'heading' => 'Tenor Madness', 'key' => 'Bb', 'style' => 'Medium Swing', 'bpm' => 120, 'show' => 'degrees',
     'chart' => "Bb7 | Eb7 | Bb7 | Fm7 Bb7 |\nEb7 | Eb7 | Bb7 | Dm7 G7 |\nCm7 | F7 | Bb7 G7 | Cm7 F7",
     'grips' => "Bb13: x 11 12 12 11 x (A13)\nEb9: x 10 11 10 11 x (E11)\nF9: x 12 13 12 13 x (E13)",
     'text' => "Bb13 on every B♭7 bar, Eb9 on E♭7, F9 on F7: all three sit around frets 10 to 13. If you've imported Tenor Madness from iReal Pro, this opens your copy."],
    ['id' => 'tl1prc1', 'type' => 'practice', 'heading' => '', 'task' => 'Play each voicing and say its scale degrees out loud, low string to high', 'minutes' => 10, 'bpm' => 0],
    ['id' => 'tl1prc2', 'type' => 'practice', 'heading' => '', 'task' => 'Play along to Tenor Madness with the B♭13, E♭9 and F9 grips', 'minutes' => 15, 'bpm' => 120],
  ];
  db()->prepare("INSERT INTO lessons (teacher_id, student_id, title, lesson_date, body, status, published_at) VALUES (?, ?, ?, '2026-12-16', ?, 'published', NOW())")
    ->execute([$t['id'], $student['id'], $title, json_encode(clean_modules($mods), JSON_UNESCAPED_UNICODE)]);
}
