<?php
// Adds up a student's practice history (practice_beats, written by api/practice.php) and draws the report
// that teachers see on /students.php and students see on /practice.php.

// "1 h 05 min", "12 min", "under a minute"
function mins_label(int $s): string {
  if ($s < 60) return $s ? 'under a minute' : '0 min';
  $m = (int)round($s / 60);
  return $m >= 60 ? intdiv($m, 60) . ' h ' . sprintf('%02d', $m % 60) . ' min' : $m . ' min';
}

// The range a report covers. $pick is '7', '14', '30' or 'lesson'; 'lesson' falls back to 7 days without a lesson date.
function practice_range(string $pick, ?string $last_lesson): array {
  $today = date('Y-m-d');
  if ($pick === 'lesson' && $last_lesson && $last_lesson <= $today)
    return ['from' => $last_lesson, 'to' => $today, 'pick' => 'lesson', 'label' => 'since the lesson on ' . date('D, M j', strtotime($last_lesson))];
  $d = in_array($pick, ['7', '14', '30'], true) ? (int)$pick : 7;
  return ['from' => date('Y-m-d', strtotime('-' . ($d - 1) . ' days')), 'to' => $today, 'pick' => (string)$d, 'label' => 'in the last ' . $d . ' days'];
}

// Everything the report shows, for one student between two dates (inclusive).
function practice_summary(int $uid, string $from, string $to): array {
  practice_table();
  $w = 'user_id = ? AND at >= ? AND at < ? + INTERVAL 1 DAY';
  $args = [$uid, $from, $to];
  $q = function (string $sql) use ($args) { $st = db()->prepare($sql); $st->execute($args); return $st->fetchAll(); };
  $days = [];
  foreach ($q("SELECT DATE(at) d, SUM(seconds) s FROM practice_beats WHERE $w GROUP BY DATE(at)") as $r) $days[$r['d']] = (int)$r['s'];
  $last = db()->prepare('SELECT MAX(at) FROM practice_beats WHERE user_id = ?'); $last->execute([$uid]);
  return [
    'total' => array_sum($days),
    'days' => $days,
    'last' => $last->fetchColumn() ?: null,
    'songs' => $q("SELECT song, song_key, section, SUM(seconds) s, SUM(IF(playing, seconds, 0)) played, MAX(IF(playing, bpm, 0)) top_bpm, MAX(at) last_at
                   FROM practice_beats WHERE $w AND song <> '' AND section IN ('Songs', 'Custom charts') GROUP BY song, song_key, section ORDER BY s DESC LIMIT 40"),
    'map' => $q("SELECT focus, SUM(seconds) s FROM practice_beats WHERE $w AND section = 'Map' AND focus <> '' GROUP BY focus ORDER BY s DESC LIMIT 20"),
    'sections' => $q("SELECT section, SUM(seconds) s FROM practice_beats WHERE $w GROUP BY section ORDER BY s DESC"),
    'instruments' => $q("SELECT instrument, SUM(seconds) s FROM practice_beats WHERE $w AND instrument <> '' GROUP BY instrument ORDER BY s DESC"),
  ];
}

// Total seconds and last practice for many students at once (the teacher's list).
function practice_totals(array $uids, string $from, string $to): array {
  if (!$uids) return [];
  practice_table();
  $in = implode(',', array_fill(0, count($uids), '?'));
  $st = db()->prepare("SELECT user_id, SUM(IF(at >= ? AND at < ? + INTERVAL 1 DAY, seconds, 0)) s, MAX(at) last_at FROM practice_beats WHERE user_id IN ($in) GROUP BY user_id");
  $st->execute(array_merge([$from, $to], array_map('intval', $uids)));
  $out = [];
  foreach ($st as $r) $out[(int)$r['user_id']] = ['s' => (int)$r['s'], 'last' => $r['last_at']];
  return $out;
}

function when_label(?string $at): string {
  if (!$at) return 'never';
  $t = strtotime($at);
  $d = (int)((strtotime('today') - strtotime(date('Y-m-d', $t))) / 86400);
  return ($d === 0 ? 'today' : ($d === 1 ? 'yesterday' : date('D, M j', $t))) . ', ' . date('g:i a', $t);
}

// The 7 / 14 / 30 days / since last lesson switch. $base is the page address to add ?range= to.
function range_switch(string $base, array $range, bool $has_lesson): string {
  $opts = ($has_lesson ? ['lesson' => 'Since last lesson'] : []) + ['7' => '7 days', '14' => '14 days', '30' => '30 days'];
  $sep = str_contains($base, '?') ? '&' : '?';
  $o = '<div class="pr-range" role="group" aria-label="Time range">';
  foreach ($opts as $k => $l) $o .= '<a href="' . h($base . $sep . 'range=' . $k) . '"' . ($range['pick'] === (string)$k ? ' class="on" aria-current="true"' : '') . '>' . h($l) . '</a>';
  return $o . '</div>';
}

function practice_report(array $sum, array $range, string $who): string {
  $o = '<style>
.pr-range{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 18px}
.pr-range a{border:1px solid var(--line);border-radius:999px;padding:5px 12px;font-size:14px;font-weight:600;color:var(--ink-soft);text-decoration:none}
.pr-range a.on{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.pr-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);padding:18px 20px;margin:0 0 16px}
.pr-card h2{font-size:18px;margin:0 0 10px}
.pr-big{font:700 30px/1.1 var(--f-display);letter-spacing:-.02em}
.pr-days{display:grid;gap:6px;margin-top:14px}
.pr-day{display:grid;grid-template-columns:92px 1fr 88px;gap:10px;align-items:center;font-size:14px}
.pr-day .bar{height:12px;border-radius:6px;background:var(--surface-2);overflow:hidden}
.pr-day .bar i{display:block;height:100%;background:var(--second);border-radius:6px}
.pr-day .n{text-align:right;color:var(--muted);font-variant-numeric:tabular-nums}
.pr-t{width:100%;border-collapse:collapse;font-size:15px}
.pr-t th,.pr-t td{text-align:left;padding:8px 6px;border-bottom:1px solid var(--line);vertical-align:top}
.pr-t th{font-size:12.5px;color:var(--muted);font-weight:700}
.pr-t td.n,.pr-t th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.pr-t .sub{display:block;color:var(--muted);font-size:13px}
@media (max-width:560px){.pr-t .hide-sm{display:none}.pr-day{grid-template-columns:78px 1fr 70px}}
</style>';
  $o .= '<section class="pr-card"><div class="pr-big">' . h(mins_label($sum['total'])) . '</div><div class="muted">'
     . h($who) . ' practiced on ' . (function ($n, $range) {
         $days = (int)((strtotime($range['to']) - strtotime($range['from'])) / 86400 + 1);
         return $range['pick'] === 'lesson' ? $n . ($n === 1 ? ' day ' : ' days ') . h($range['label']) : $n . ' of the last ' . $days . ' days';
       })(count(array_filter($sum['days'])), $range)
     . ' · last practiced ' . h(when_label($sum['last'])) . '</div>';
  $max = max(1, ...array_values($sum['days'] ?: [0]));
  $o .= '<div class="pr-days">';
  for ($t = strtotime($range['to']); $t >= strtotime($range['from']); $t -= 86400) {
    $d = date('Y-m-d', $t); $s = $sum['days'][$d] ?? 0;
    $o .= '<div class="pr-day"><span>' . h(date('D, M j', $t)) . '</span><span class="bar"><i style="width:' . round($s / $max * 100, 1) . '%"></i></span><span class="n">' . ($s ? h(mins_label($s)) : '–') . '</span></div>';
  }
  $o .= '</div></section>';
  if (!$sum['total']) return $o . '<p class="muted">Nothing recorded ' . h($range['label']) . '. Practice is recorded while ' . h($who === 'You' ? 'you are' : 'they are') . ' logged in and using the fretboard map.</p>';

  if ($sum['songs']) {
    $o .= '<section class="pr-card"><h2>Songs and charts</h2><table class="pr-t"><tr><th>Song</th><th>Key</th><th class="n hide-sm">Top tempo</th><th class="n hide-sm">Playing</th><th class="n">Time</th></tr>';
    foreach ($sum['songs'] as $r)
      $o .= '<tr><td>' . h($r['song']) . '<span class="sub">' . h($r['section'] === 'Custom charts' ? 'Custom chart' : 'Song') . ' · last ' . h(when_label($r['last_at'])) . '</span></td><td>' . h($r['song_key'] ?: '–') . '</td>'
         . '<td class="n hide-sm">' . ((int)$r['top_bpm'] ? (int)$r['top_bpm'] . ' bpm' : '–') . '</td><td class="n hide-sm">' . ((int)$r['played'] ? h(mins_label((int)$r['played'])) : '–') . '</td><td class="n">' . h(mins_label((int)$r['s'])) . '</td></tr>';
    $o .= '</table><p class="muted" style="font-size:13.5px;margin:10px 0 0">Playing is time with the band or follow-along running; the rest is reading or working through the chart.</p></section>';
  }
  if ($sum['map']) {
    $o .= '<section class="pr-card"><h2>On the fretboard map</h2><table class="pr-t"><tr><th>Key and position</th><th class="n">Time</th></tr>';
    foreach ($sum['map'] as $r) $o .= '<tr><td>' . h($r['focus']) . '</td><td class="n">' . h(mins_label((int)$r['s'])) . '</td></tr>';
    $o .= '</table></section>';
  }
  $o .= '<section class="pr-card"><h2>Where the time went</h2><table class="pr-t">';
  foreach ($sum['sections'] as $r) $o .= '<tr><td>' . h($r['section'] ?: 'Other') . '</td><td class="n">' . h(mins_label((int)$r['s'])) . '</td></tr>';
  if (count($sum['instruments']) > 1) foreach ($sum['instruments'] as $r) $o .= '<tr><td class="muted">On ' . h($r['instrument']) . '</td><td class="n muted">' . h(mins_label((int)$r['s'])) . '</td></tr>';
  return $o . '</table></section>';
}
