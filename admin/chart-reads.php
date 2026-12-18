<?php
// Admin: chart photos read by api/chart-photo.php. Usage and failure reasons only; no photos are kept.
require __DIR__ . '/../app/bootstrap.php';
$u = require_admin();
chart_reads_table();

$month = db()->query("SELECT COUNT(*) n, SUM(ok) good, SUM(in_tokens) tin, SUM(out_tokens) tout,
    SUM(CASE WHEN model LIKE 'claude-haiku%' THEN in_tokens * 0.10 + out_tokens * 0.50 ELSE in_tokens * 2 + out_tokens * 10 END) / 1000000 cost
  FROM chart_reads WHERE created_at >= DATE_FORMAT(CURDATE(), '%Y-%m-01')")->fetch();
$rows = db()->query('SELECT r.created_at, r.model, r.ok, r.why, r.in_tokens, r.out_tokens, r.ms, u.email
  FROM chart_reads r LEFT JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT 200')->fetchAll();

// what the site reads as the key, without showing it: shape, length, and any characters that don't belong
$k = ANTHROPIC_API_KEY;
$keyInfo = $k === '' ? 'No key set.' : sprintf('Starts %s, ends %s, %d characters%s%s.',
  h(substr($k, 0, 14)), h(substr($k, -4)), strlen($k),
  str_starts_with($k, 'sk-ant-api') ? '' : '; it should start with sk-ant-api',
  preg_match('/[^A-Za-z0-9_\-]/', $k, $m) ? '; it holds a character that shouldn\'t be there (' . h(json_encode($m[0])) . '), such as a space, quote or line break' : '');
page_top('Chart photos'); ?>
<style>
main.narrow{max-width:1100px}
.cr{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius-card);overflow:hidden;font-size:14px;margin:0 0 32px}
.cr th,.cr td{text-align:left;vertical-align:top;padding:9px 12px;border-bottom:1px solid var(--line)}
.cr th{font-size:12.5px;color:var(--muted);font-weight:700}
.cr td.n{font-family:var(--f-mono);text-align:right;white-space:nowrap}
.cr .bad{color:#C4453A;font-weight:700}
.cr .why{color:var(--ink-soft);font-size:13px;word-break:break-word}
</style>
<h1>Chart photos</h1>
<p class="muted">Each photo a member had read, newest first, with the reason when it failed. Photos aren’t kept. Settings: <code>anthropic_api_key</code>, <code>chart_photo_daily_limit</code> (<?= CHART_PHOTO_DAILY ?>), <code>chart_photo_monthly_cap</code> (<?= CHART_PHOTO_MONTHLY ?>). The reader is <?= ANTHROPIC_API_KEY === '' ? '<b>off</b> (no API key)' : '<b>on</b>' ?>.</p>
<p>API key as the site reads it: <?= $keyInfo ?> A Claude API key is usually 108 characters.</p>
<p>This month: <b><?= (int)$month['n'] ?></b> reads, <?= (int)$month['good'] ?> worked, about <b>$<?= number_format((float)$month['cost'], 3) ?></b>.</p>
<table class="cr">
  <thead><tr><th>When</th><th>Member</th><th>Reader</th><th>Result</th><th>Tokens in / out</th><th>Time</th></tr></thead>
  <tbody>
  <?php if (!$rows): ?><tr><td colspan="6" class="muted">No photos read yet.</td></tr><?php endif; ?>
  <?php foreach ($rows as $r): ?>
    <tr>
      <td><?= h($r['created_at']) ?></td>
      <td><?= h($r['email'] ?? '') ?></td>
      <td><?= h(str_replace('claude-', '', $r['model'])) ?></td>
      <td><?= $r['ok'] ? 'Read' : '<span class="bad">Failed</span>' ?><?php if ($r['why']): ?><div class="why"><?= h($r['why']) ?></div><?php endif; ?></td>
      <td class="n"><?= (int)$r['in_tokens'] ?> / <?= (int)$r['out_tokens'] ?></td>
      <td class="n"><?= number_format($r['ms'] / 1000, 1) ?> s</td>
    </tr>
  <?php endforeach; ?>
  </tbody>
</table>
<?php page_bottom();
