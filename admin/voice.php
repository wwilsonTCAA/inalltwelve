<?php
// Admin: commands the fretboard map missed, most common first, so new phrases can be taught to the command rules.
require __DIR__ . '/../app/bootstrap.php';
$u = require_admin();
voice_misses_table();

$days = in_array($_GET['days'] ?? '', ['7', '30', 'all'], true) ? $_GET['days'] : '30';
$showHandled = !empty($_GET['handled']);
$where = ($days === 'all' ? '1' : 'created_at >= NOW() - INTERVAL ' . (int)$days . ' DAY') . ($showHandled ? '' : ' AND handled = 0');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $norm = (string)($_POST['norm'] ?? '');
  $set = ($_POST['do'] ?? '') === 'reopen' ? 0 : 1;
  if ($norm !== '') db()->prepare('UPDATE voice_misses SET handled = ? WHERE norm = ?')->execute([$set, $norm]);
  redirect('/admin/voice.php?' . http_build_query(['days' => $days, 'handled' => $showHandled ? 1 : null]));
}

if (isset($_GET['csv'])) {
  header('Content-Type: text/csv; charset=utf-8');
  header('Content-Disposition: attachment; filename="missed-commands-' . date('Y-m-d') . '.csv"');
  $out = fopen('php://output', 'w');
  fputcsv($out, ['when', 'said', 'other hearings', 'how', 'kind', 'understood part', 'where', 'member', 'handled']);
  $st = db()->query("SELECT created_at, text, alts, how, kind, did, ctx, user_id, handled FROM voice_misses WHERE $where ORDER BY id DESC LIMIT 20000");
  foreach ($st as $r) {
    $alts = $r['alts'] ? implode(' | ', json_decode($r['alts'], true) ?: []) : '';
    fputcsv($out, [$r['created_at'], $r['text'], $alts, $r['how'], $r['kind'], $r['did'], $r['ctx'], $r['user_id'] ? 'yes' : 'no', $r['handled'] ? 'yes' : 'no']);
  }
  exit;
}

$groups = db()->query("SELECT norm, COUNT(*) n, MAX(created_at) last_at, MAX(handled) handled,
    SUM(how = 'voice') voice, SUM(kind = 'undone') undone, SUM(kind = 'partial') partial,
    SUBSTRING_INDEX(GROUP_CONCAT(text ORDER BY id DESC SEPARATOR '\n'), '\n', 1) example,
    SUBSTRING_INDEX(GROUP_CONCAT(alts ORDER BY id DESC SEPARATOR '\n'), '\n', 1) alts,
    SUBSTRING_INDEX(GROUP_CONCAT(ctx ORDER BY id DESC SEPARATOR '\n'), '\n', 1) ctx
  FROM voice_misses WHERE $where GROUP BY norm ORDER BY n DESC, last_at DESC LIMIT 300")->fetchAll();
$total = (int)db()->query("SELECT COUNT(*) FROM voice_misses WHERE $where")->fetchColumn();
$recent = db()->query("SELECT created_at, text, alts, how, kind, did, ctx FROM voice_misses WHERE $where ORDER BY id DESC LIMIT 100")->fetchAll();
$q = fn(array $p) => '?' . http_build_query(array_merge(['days' => $days, 'handled' => $showHandled ? 1 : null], $p));
$kindLabel = ['missed' => 'Not understood', 'partial' => 'Partly understood', 'undone' => 'Undone right after'];

page_top('Missed commands'); ?>
<style>
main.narrow{max-width:1100px}
.vm-bar{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin:0 0 18px}
.vm-bar a{color:var(--ink-soft)}.vm-bar a.on{color:var(--ink);font-weight:700;text-decoration:none}
.vm{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);overflow:hidden;font-size:14.5px;margin:0 0 32px}
.vm th,.vm td{text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid var(--line)}
.vm th{font-size:12.5px;color:var(--muted);font-weight:700}
.vm td.n{font:700 15px var(--f-mono);text-align:right;width:3.5em}
.vm .alts,.vm .meta{color:var(--muted);font-size:13px}
.vm .said{font-weight:600}
.vm button{appearance:none;border:1px solid var(--line);background:none;color:var(--ink-soft);border-radius:8px;padding:5px 10px;font:600 13px var(--f-body);cursor:pointer;white-space:nowrap}
.vm tr.done{opacity:.5}
</style>
<h1>Missed commands</h1>
<p class="muted">What people typed or said on the fretboard map that it didn’t understand, understood only in part, or undid straight away. Words only: no audio. Mark a phrase handled once the command rules know it.</p>
<div class="vm-bar">
  <span>
    <?php foreach (['7' => 'Last 7 days', '30' => 'Last 30 days', 'all' => 'All time'] as $k => $l): ?>
      <a class="<?= $k === $days ? 'on' : '' ?>" href="<?= h('?' . http_build_query(['days' => $k, 'handled' => $showHandled ? 1 : null])) ?>"><?= h($l) ?></a>&nbsp;
    <?php endforeach; ?>
  </span>
  <a href="<?= h($q(['handled' => $showHandled ? null : 1])) ?>"><?= $showHandled ? 'Hide handled' : 'Show handled' ?></a>
  <a href="<?= h($q(['csv' => 1])) ?>">Download CSV</a>
  <span class="muted"><?= $total ?> in this view</span>
</div>

<h2>By phrase</h2>
<?php if (!$groups): ?><p class="muted">Nothing yet.</p><?php else: ?>
<table class="vm">
  <tr><th>Times</th><th>Latest wording</th><th>Details</th><th></th></tr>
  <?php foreach ($groups as $g): $alts = $g['alts'] ? (json_decode($g['alts'], true) ?: []) : []; ?>
  <tr class="<?= $g['handled'] ? 'done' : '' ?>">
    <td class="n"><?= (int)$g['n'] ?></td>
    <td><span class="said">“<?= h($g['example']) ?>”</span><?php if ($alts): ?><div class="alts">also heard: <?= h(implode(' · ', $alts)) ?></div><?php endif; ?></td>
    <td class="meta"><?= h(implode(', ', array_filter([(int)$g['voice'] ? (int)$g['voice'] . ' spoken' : '', (int)$g['n'] - (int)$g['voice'] ? ((int)$g['n'] - (int)$g['voice']) . ' typed' : '']))) ?><?= $g['partial'] ? ', ' . (int)$g['partial'] . ' partly understood' : '' ?><?= $g['undone'] ? ', ' . (int)$g['undone'] . ' undone' : '' ?><br>last <?= h(date('M j, g:i a', strtotime($g['last_at']))) ?><?= $g['ctx'] ? ' · ' . h($g['ctx']) : '' ?></td>
    <td><form method="post" action="<?= h($q([])) ?>"><?= csrf_field() ?><input type="hidden" name="norm" value="<?= h($g['norm']) ?>"><input type="hidden" name="do" value="<?= $g['handled'] ? 'reopen' : 'done' ?>"><button><?= $g['handled'] ? 'Reopen' : 'Handled' ?></button></form></td>
  </tr>
  <?php endforeach; ?>
</table>
<?php endif; ?>

<h2>Latest 100</h2>
<?php if ($recent): ?>
<table class="vm">
  <tr><th>When</th><th>Said or typed</th><th>What happened</th></tr>
  <?php foreach ($recent as $r): $alts = $r['alts'] ? (json_decode($r['alts'], true) ?: []) : []; ?>
  <tr>
    <td class="meta"><?= h(date('M j, g:i a', strtotime($r['created_at']))) ?></td>
    <td><span class="said">“<?= h($r['text']) ?>”</span><?php if ($alts): ?><div class="alts">also heard: <?= h(implode(' · ', $alts)) ?></div><?php endif; ?></td>
    <td class="meta"><?= h($kindLabel[$r['kind']] ?? $r['kind']) ?> · <?= $r['how'] === 'voice' ? 'spoken' : 'typed' ?><?= $r['did'] ? ' · understood: ' . h($r['did']) : '' ?><?= $r['ctx'] ? ' · ' . h($r['ctx']) : '' ?></td>
  </tr>
  <?php endforeach; ?>
</table>
<?php else: ?><p class="muted">Nothing yet.</p><?php endif;
page_bottom();
