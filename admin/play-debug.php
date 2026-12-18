<?php
// Admin: what the play-along listener measured, newest first (sent only from pages opened with ?debug).
require __DIR__ . '/../app/bootstrap.php';
$u = require_admin();
$f = __DIR__ . '/../app/cache/play-debug.log';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST') { csrf_check(); @unlink($f); redirect('/admin/play-debug.php'); }
$rows = array_reverse(array_map(fn($l) => json_decode($l, true) ?: [], is_file($f) ? file($f, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) : []));
page_top('Play along debug');
?>
<style>
.pd{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);font-size:13.5px}
.pd th,.pd td{text-align:left;padding:7px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
.pd th{font-size:12.5px;color:var(--muted);font-weight:700}
</style>
<h1>Play along debug</h1>
<p class="muted">Each line is one look by the listener at the last few seconds it heard. Open the Fretboard map with <code>?debug</code> (for example <code>/chord-map/?debug</code>) and play a recording to add lines. <b>Beat error</b> is how far the pinned chart sits from the beats it hears (plus = the chart is behind the sound). Times are UTC.</p>
<form method="post" style="margin:0 0 14px"><?= csrf_field() ?><button class="btn ghost" type="submit">Clear the log</button></form>
<div style="overflow-x:auto"><table class="pd" id="playdebug"><thead><tr><th>When</th><th>Video time</th><th>BPM</th><th>Locked</th><th>Beat error</th><th>Margin</th><th>Grid</th><th>Key shift</th><th>Delay used</th><th>Pins</th><th>Speed</th><th>Song</th><th>Video</th></tr></thead><tbody>
<?php foreach ($rows as $r): ?>
<tr><td><?= h(substr($r['at'] ?? '', 11, 8)) ?></td><td><?= h($r['vt'] ?? '') ?></td><td><?= h(isset($r['bpm']) ? round($r['bpm']) : '') ?></td><td><?= !empty($r['locked']) ? (!empty($r['skip']) ? 'yes, skipped' : 'yes') : '' ?></td><td><?= isset($r['err_ms']) ? h(round($r['err_ms'])) . ' ms' : '' ?></td><td><?= h($r['margin'] ?? '') ?></td><td><?= ($r['step'] ?? 1) == 2 ? 'half beat' : 'beat' ?></td><td><?= h($r['tr'] ?? '') ?></td><td><?= h(($r['lat_ms'] ?? '') . ' ms ' . ($r['lat_how'] ?? '')) ?></td><td><?= h($r['pins'] ?? '') ?></td><td><?= h($r['rate'] ?? '') ?></td><td><?= h($r['song'] ?? '') ?></td><td><?= h($r['vid'] ?? '') ?></td></tr>
<?php endforeach; ?>
</tbody></table></div>
<h2 style="margin-top:24px">As text</h2>
<p class="muted">Copy all of this and paste it to Claude.</p>
<textarea readonly rows="8" style="width:100%;font:12px var(--f-mono)" onclick="this.select()"><?= h(implode("\n", array_map(fn($r) => implode(' ', [substr($r['at'] ?? '', 11, 8), 'vt=' . ($r['vt'] ?? ''), 'bpm=' . (isset($r['bpm']) ? round($r['bpm']) : ''), 'lock=' . (!empty($r['locked']) ? (!empty($r['skip']) ? 'skip' : 'y') : 'n'), 'err=' . (isset($r['err_ms']) ? round($r['err_ms']) : ''), 'm=' . ($r['margin'] ?? ''), 'st=' . ($r['step'] ?? ''), 'tr=' . ($r['tr'] ?? ''), 'lat=' . ($r['lat_ms'] ?? '') . substr($r['lat_how'] ?? '', 0, 1), 'pins=' . ($r['pins'] ?? '')]), $rows))) ?></textarea>
<?php page_bottom();
