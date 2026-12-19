<?php
// Teacher: write one page of a student's Lessons. /lesson.php?student=ID starts a new page, /lesson.php?id=ID edits one.
// Publish shows it in the student's Lessons tab in the fretboard map within about 30 seconds. Plan: docs/INSTRUCTOR-PLAN.md.
require __DIR__ . '/app/bootstrap.php';
require __DIR__ . '/app/lessons.php';
$u = require_login();
if (($u['role'] ?? '') !== 'teacher' || is_admin($u)) redirect('/students.php');
if (!is_approved($u)) redirect('/account.php');
lessons_table();

$lesson = null;
if (!empty($_GET['id'])) {
  $st = db()->prepare('SELECT * FROM lessons WHERE id = ? AND teacher_id = ?');
  $st->execute([(int)$_GET['id'], $u['id']]);
  $lesson = $st->fetch() ?: null;
  if (!$lesson) { http_response_code(404); page_top('Lesson'); echo '<h1>Page not found</h1><p class="muted"><a href="/students.php">Back to your students</a></p>'; page_bottom(); exit; }
}
$sid = $lesson ? (int)$lesson['student_id'] : (int)($_GET['student'] ?? 0);
if (!is_my_student($u, $sid)) { http_response_code(404); page_top('Lesson'); echo '<h1>Not one of your students</h1><p class="muted"><a href="/students.php">Back to your students</a></p>'; page_bottom(); exit; }
$who = db()->prepare('SELECT display_name, email FROM users WHERE id = ?'); $who->execute([$sid]); $s = $who->fetch();
$name = $s['display_name'] ?: $s['email'];
$back = '/students.php?id=' . $sid;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  csrf_check();
  $do = (string)($_POST['do'] ?? 'draft');
  if ($do === 'delete' && $lesson) {
    db()->prepare('DELETE FROM lesson_checks WHERE lesson_id = ?')->execute([$lesson['id']]);
    db()->prepare('DELETE FROM lessons WHERE id = ?')->execute([$lesson['id']]);
    $_SESSION['flash'] = 'Page deleted.';
    redirect($back . '#book');
  }
  $title = mb_substr(trim(preg_replace('/\s+/u', ' ', (string)($_POST['title'] ?? ''))), 0, 120);
  if ($title === '') {
    $n = db()->prepare('SELECT COUNT(*) FROM lessons WHERE teacher_id = ? AND student_id = ?'); $n->execute([$u['id'], $sid]);
    $title = 'Lesson ' . ((int)$n->fetchColumn() + ($lesson ? 0 : 1));
  }
  $body = json_encode(clean_modules(json_decode((string)($_POST['modules'] ?? '[]'), true)), JSON_UNESCAPED_UNICODE);
  $pub = $do === 'publish';
  $ldate = clean_date($_POST['lesson_date'] ?? '') ?: date('Y-m-d');
  if ($lesson) {
    $wasPub = $lesson['status'] === 'published';
    db()->prepare('UPDATE lessons SET title = ?, lesson_date = ?, body = ?, status = ?, updated_at = ' . ($pub && $wasPub ? 'NOW()' : 'updated_at') . ', published_at = ' . ($pub && !$wasPub ? 'NOW()' : 'published_at') . ' WHERE id = ?')
      ->execute([$title, $ldate, $body, $pub || ($wasPub && $do !== 'unpublish') ? 'published' : 'draft', $lesson['id']]);
    $id = (int)$lesson['id'];
  } else {
    db()->prepare('INSERT INTO lessons (teacher_id, student_id, title, lesson_date, body, status, published_at) VALUES (?, ?, ?, ?, ?, ?, ' . ($pub ? 'NOW()' : 'NULL') . ')')
      ->execute([$u['id'], $sid, $title, $ldate, $body, $pub ? 'published' : 'draft']);
    $id = (int)db()->lastInsertId();
  }
  $_SESSION['flash'] = $pub ? 'Published. ' . $name . ' sees it in their Lessons within about 30 seconds.' : ($do === 'unpublish' ? 'Moved back to drafts; ' . $name . ' no longer sees it.' : 'Draft saved. Only you can see it.');
  redirect('/lesson.php?id=' . $id);
}
$msg = $_SESSION['flash'] ?? null; unset($_SESSION['flash']);
$mods = $lesson ? (json_decode($lesson['body'], true) ?: []) : [['id' => bin2hex(random_bytes(4)), 'type' => 'note', 'heading' => '', 'text' => '']];
$isPub = $lesson && $lesson['status'] === 'published';

page_top(($lesson ? $lesson['title'] : 'New lesson') . ' · ' . $name); ?>
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&display=swap" rel="stylesheet">
<style>
main.narrow{max-width:820px}
.lp{background:#FFFCF6;color:#2A1E17;border:1px solid #E2D5C2;border-radius:6px;box-shadow:0 1px 0 #E2D5C2,0 10px 30px -18px rgba(42,30,23,.45);padding:26px 26px 20px;margin:10px 0 20px}
[data-theme="dark"] .lp{background:#EFE7DA}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .lp{background:#EFE7DA}}
.lp-head{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;border-bottom:2px solid #2A1E17;padding:0 0 10px;margin:0 0 6px}
.lp-head input{flex:1;min-width:220px;font:800 28px/1.2 var(--f-display);letter-spacing:-.02em;color:#2A1E17;background:none;border:0;border-bottom:1px dashed #B9A994;padding:2px 0}
.lp-head span,.lp-head .ld{color:#6F5F52;font-size:14px}
.lp-head .ld input{font:500 14px var(--f-body);color:#2A1E17;background:none;border:1px solid #D8C8B2;border-radius:6px;padding:3px 6px;margin-left:4px}
.mod{border-bottom:1px solid #E2D5C2;padding:14px 0}
.mod-top{display:flex;gap:8px;align-items:center;margin:0 0 8px}
.mod-top b{font:700 12.5px var(--f-body);color:#A9501F;letter-spacing:.01em}
.mod-top input{flex:1;font:700 17px var(--f-body);color:#2A1E17;background:none;border:0;border-bottom:1px dashed #E2D5C2;padding:2px 0;min-width:0}
.mod-top button{appearance:none;border:1px solid #E2D5C2;background:#FFFCF6;color:#66564A;border-radius:7px;width:32px;height:32px;cursor:pointer;font:600 15px var(--f-body)}
.mod label{display:flex;flex-direction:column;gap:4px;font:600 13px var(--f-body);color:#66564A;margin:0 0 8px}
.mod input:not(.h),.mod textarea,.mod select{font:400 15.5px var(--f-body);color:#2A1E17;background:#F7F1E7;border:1px solid #E2D5C2;border-radius:7px;padding:8px 10px;width:100%}
.mod textarea{min-height:70px;resize:vertical}
.mod textarea.mono,.mod input.mono{font:500 15px var(--f-mono)}
.mod .row{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px}
.mod .hint{font:400 13px var(--f-body);color:#6F5F52;margin:-2px 0 8px}
.add{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:14px 0 0}
.add span{font:600 13px var(--f-body);color:#6F5F52;margin-right:4px}
.add button{appearance:none;border:1px dashed #B9A994;background:none;color:#2A1E17;border-radius:999px;padding:6px 12px;font:600 13.5px var(--f-body);cursor:pointer;min-height:34px}
.acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.acts .sp{flex:1}
.state{display:inline-block;border:1px solid var(--line);border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700}
.state.pub{border-color:var(--second);color:var(--second)}
</style>
<p style="margin:0 0 8px"><a href="<?= h($back) ?>#book">← <?= h($name) ?></a></p>
<?= notice($msg, 'ok') ?>
<p class="muted" style="margin:0">Lessons for <?= h($name) ?> · <span class="state <?= $isPub ? 'pub' : '' ?>"><?= $isPub ? 'Published' : 'Draft' ?></span></p>
<div class="notice ok" id="draftNote" hidden><span>Your unsaved changes from last time are back. Save or publish to keep them.</span><button type="button" class="btn ghost" id="draftDrop">Discard changes</button></div>
<form method="post" id="lf">
  <?= csrf_field() ?>
  <input type="hidden" name="modules" id="modsIn">
  <div class="lp">
    <div class="lp-head"><input name="title" value="<?= h($lesson['title'] ?? '') ?>" placeholder="Lesson title, e.g. Lesson 3: shell voicings" maxlength="120" aria-label="Page title"><label class="ld">Lesson date <input type="date" name="lesson_date" value="<?= h($lesson['lesson_date'] ?? date('Y-m-d')) ?>"></label></div>
    <div id="mods"></div>
    <div class="add"><span>Add</span><?php foreach (LESSON_MODULES as $k => $l): ?><button type="button" data-add="<?= $k ?>">+ <?= h($l) ?></button><?php endforeach; ?></div>
  </div>
  <div class="acts">
    <button class="btn" name="do" value="publish"><?= $isPub ? 'Save and update' : 'Publish to ' . h($name) ?></button>
    <?php if (!$isPub): ?><button class="btn ghost" name="do" value="draft">Save draft</button><?php else: ?><button class="btn ghost" name="do" value="unpublish">Move to drafts</button><?php endif; ?>
    <span class="sp"></span>
    <?php if ($lesson): ?><button class="btn ghost" name="do" value="delete" id="del">Delete page</button><?php endif; ?>
  </div>
</form>
<script>
(function(){
const TYPES=<?= json_encode(LESSON_MODULES) ?>;
const GRIPHINT=`<p class="hint">One grip per line: the chord name, a colon, then six frets from the low E string to the high e (x = not played). Add the root the student doesn't play in brackets, string and fret, like (E6) or (A13): it shows as a dashed R. Finger numbers can follow a | sign: <span class="mono">x 5 6 5 6 x | x 1 2 1 3 x</span>. A 13th grip also fits the tune's 7th chords.</p>`;
const SHOWSEL=m=>`<label>Numbers on the diagrams<select data-f="show">${[['degrees','Scale degrees'],['fingers','Fingers'],['both','Both']].map(([v,t])=>`<option value="${v}" ${(m.show||'degrees')===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
const SONGS=<?= json_encode((object)songbook_titles(), JSON_UNESCAPED_UNICODE) ?>;
const LICKS=<?= json_encode((object)lick_titles(), JSON_UNESCAPED_UNICODE) ?>;
const STYLES=['Medium Swing','Up Tempo Swing','Ballad','Bossa Nova','Even 8ths','Medium Shuffle','Funk','Waltz','Reggae'];
let mods=<?= json_encode($mods, JSON_UNESCAPED_UNICODE) ?>;
const box=document.getElementById('mods');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rid=()=>Math.random().toString(36).slice(2,10);
const F={
  note:m=>`<label>Notes<textarea data-f="text" rows="4" placeholder="What we covered, what to work on">${esc(m.text)}</textarea></label>`,
  chords:m=>`<label>Chord symbols<input class="mono" data-f="chords" value="${esc(m.chords)}" placeholder="Bb7 Eb9 F13"></label><p class="hint">Separate chords with spaces. Write them as you would on paper: Cmaj7, Am7, D7b9, F#m7b5, Bdim7, G7sus. The student can play them in a row with the band.</p>`,
  voicings:m=>`<label>Grips<textarea class="mono" data-f="grips" rows="4" placeholder="Bb7: 6 x 6 7 x x&#10;Bb9: x 5 6 5 6 x (E6)">${esc(m.grips)}</textarea></label>${GRIPHINT}<div class="row">${SHOWSEL(m)}</div><label>Note (optional)<textarea data-f="text" rows="2" placeholder="Say each scale degree as you play it">${esc(m.text)}</textarea></label>`,
  changes:m=>`<div class="row"><label>Key<input data-f="key" value="${esc(m.key)}" placeholder="Bb, or Cm for minor"></label><label>Groove<select data-f="style">${STYLES.map(s=>`<option ${s===(m.style||'Medium Swing')?'selected':''}>${s}</option>`).join('')}</select></label><label>Tempo<input type="number" min="40" max="400" data-f="bpm" value="${m.bpm||''}" placeholder="120"></label></div><label>Chart<textarea class="mono" data-f="chart" rows="4" placeholder="| Bb7 | Eb7 | Bb7 | Bb7 |\n| Eb7 | Eb7 | Bb7 | G7 |\n| Cm7 | F7 | Bb7 G7 | Cm7 F7 |">${esc(m.chart)}</textarea></label><p class="hint">Bars between | lines; two chords in one bar share it. The student opens it in Songs and plays it with the band, with the neck following along. If the heading is the tune's name and the student has imported that tune, their own copy opens.</p><label>Grips to play it with (optional)<textarea class="mono" data-f="grips" rows="3" placeholder="Bb13: x 11 12 12 11 x (A13)">${esc(m.grips)}</textarea></label>${GRIPHINT}<div class="row">${SHOWSEL(m)}</div><label>Note (optional)<textarea data-f="text" rows="2">${esc(m.text)}</textarea></label>`,
  tune:m=>`<label>From the songbook<select data-f="song"><option value="">Choose a tune…</option>${Object.entries(SONGS).map(([id,t])=>`<option value="${esc(id)}" ${id===m.song?'selected':''}>${esc(t)}</option>`).join('')}</select></label><label>Or an iReal Pro link<input class="mono" data-f="link" value="${esc(m.link)}" placeholder="irealb://…"></label><div class="row"><label>Tempo to work at<input type="number" min="40" max="400" data-f="bpm" value="${m.bpm||''}" placeholder="songbook tempo"></label><label>Key of your grips<input data-f="key" value="${esc(m.key)}" placeholder="Bb" maxlength="4"></label></div><label>Grips for this tune<textarea class="mono" data-f="grips" rows="4" placeholder="Bb13: 6 x 6 7 8 x&#10;Eb9: x 6 5 6 6 x">${esc(m.grips)}</textarea></label><p class="hint">Optional. One grip per line, like Voicings. When the student opens the tune, every bar with that chord uses your grip on the cards and the neck. If they play it in another key, the grips move with it.</p><div class="row">${SHOWSEL(m)}</div><label>What to work on<textarea data-f="text" rows="2" placeholder="Learn the head; target the 3rds on each chord">${esc(m.text)}</textarea></label>`,
  practice:m=>`<label>Task<textarea data-f="task" rows="2" placeholder="Walk the bass line through the blues">${esc(m.task)}</textarea></label><div class="row"><label>Minutes a day<input type="number" min="0" max="240" data-f="minutes" value="${m.minutes||''}"></label><label>Target tempo<input type="number" min="0" max="400" data-f="bpm" value="${m.bpm||''}"></label></div><p class="hint">The student ticks it off in their lesson book, and you see it under Since last lesson.</p>`,
  lick:m=>`<label>Phrase (lick or arpeggio)<select data-f="lick"><option value="">Choose one…</option>${Object.entries(LICKS).map(([id,t])=>`<option value="${esc(id)}" ${id===m.lick?'selected':''}>${esc(t)}</option>`).join('')}</select></label><div class="row"><label>Key<input data-f="key" value="${esc(m.key)}" placeholder="Bb, or Cm"></label><label>Tempo<input type="number" min="0" max="400" data-f="bpm" value="${m.bpm||''}" placeholder="bpm"></label></div><p class="hint">The student opens it in Songs, in this key: on the neck in any shape, as tab with scale degrees, over the band. Leave the key empty to use whatever key they're in.</p><label>Note (optional)<textarea data-f="text" rows="2" placeholder="Take it around the cycle; start at 80 bpm">${esc(m.text)}</textarea></label>`,
  video:m=>`<label>Link<input data-f="url" value="${esc(m.url)}" placeholder="https://www.youtube.com/watch?v=…"></label><label>What to watch for<textarea data-f="text" rows="2">${esc(m.text)}</textarea></label>`,
};
function draw(){
  box.innerHTML=mods.map((m,i)=>`<div class="mod" data-i="${i}"><div class="mod-top"><b>${esc(TYPES[m.type])}</b><input class="h" data-f="heading" value="${esc(m.heading)}" placeholder="Heading (optional)" aria-label="Heading"><button type="button" data-mv="-1" aria-label="Move up" ${i?'':'disabled'}>↑</button><button type="button" data-mv="1" aria-label="Move down" ${i<mods.length-1?'':'disabled'}>↓</button><button type="button" data-rm="1" aria-label="Remove">×</button></div>${F[m.type](m)}</div>`).join('')||'<p class="hint" style="padding:14px 0">Add a module below to start the page.</p>';
}
box.addEventListener('input',e=>{const f=e.target.dataset.f,d=e.target.closest('.mod');if(!f||!d)return;mods[+d.dataset.i][f]=e.target.value;});
box.addEventListener('change',e=>{const f=e.target.dataset.f,d=e.target.closest('.mod');if(!f||!d)return;mods[+d.dataset.i][f]=e.target.value;});
box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const i=+b.closest('.mod').dataset.i;
  if(b.dataset.rm){if(!confirmRm(mods[i]))return;mods.splice(i,1);}else if(b.dataset.mv){const j=i+ +b.dataset.mv;[mods[i],mods[j]]=[mods[j],mods[i]];}draw();});
const confirmRm=m=>Object.entries(m).every(([k,v])=>['id','type'].includes(k)||!v)||window.confirm('Remove this '+TYPES[m.type].toLowerCase()+'?');
document.querySelector('.add').addEventListener('click',e=>{const t=e.target.dataset.add;if(!t)return;mods.push({id:rid(),type:t,heading:''});draw();const all=box.querySelectorAll('.mod');const last=all[all.length-1];if(last){const f=last.querySelector('textarea,input:not(.h),select');if(f)f.focus();}});
/* Site rule (docs/STYLE-GUIDE.md, Persistent state): unsaved edits are kept on this device and come back on the next visit,
   with a Discard button. Kept only while the saved page hasn't changed since; saving or publishing clears it. */
const lf=document.getElementById('lf'),tIn=lf.querySelector('[name=title]'),dIn=lf.querySelector('[name=lesson_date]');
const DKEY='ia12-lesson-edit-'+<?= json_encode($lesson ? 'p' . $lesson['id'] : 's' . $sid) ?>,BASE=<?= json_encode($lesson ? md5($lesson['title'] . '|' . $lesson['lesson_date'] . '|' . $lesson['body']) : 'new') ?>;
const keepDraft=()=>{try{localStorage.setItem(DKEY,JSON.stringify({base:BASE,title:tIn.value,date:dIn.value,mods,at:Date.now()}));}catch(e){}};
const dropDraft=()=>{try{localStorage.removeItem(DKEY);}catch(e){}};
try{const d=JSON.parse(localStorage.getItem(DKEY)||'null');
  if(d&&d.base===BASE&&Array.isArray(d.mods)&&Date.now()-d.at<60*864e5){mods=d.mods;tIn.value=d.title||'';if(d.date)dIn.value=d.date;const n=document.getElementById('draftNote');n.hidden=false;n.style.cssText='display:flex;gap:12px;align-items:center;flex-wrap:wrap';}
  else if(d)dropDraft();}catch(e){}
document.getElementById('draftDrop').addEventListener('click',()=>{dropDraft();location.reload();});
lf.addEventListener('input',keepDraft);lf.addEventListener('change',keepDraft);
box.addEventListener('click',()=>setTimeout(keepDraft));document.querySelector('.add').addEventListener('click',()=>setTimeout(keepDraft));
lf.addEventListener('submit',e=>{
  if(e.submitter&&e.submitter.value==='delete'&&!window.confirm('Delete this page? The student will no longer see it.')){e.preventDefault();return;}
  document.getElementById('modsIn').value=JSON.stringify(mods);dropDraft();});
draw();
})();
</script>
<?php page_bottom();
