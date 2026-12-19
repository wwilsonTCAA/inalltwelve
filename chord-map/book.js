/* In All Twelve: Lessons, a section of the fretboard map (it was called Lesson book).
   Loaded by chord-map/index.php for every approved account that isn't a teacher, after the main script, so it can use
   the map's own functions through window.IA12_MAP (set at the end of the main script). It adds a "Lessons"
   tab to the section switch; pages come from api/lessons.php, written by a teacher on /lesson.php or saved by the
   student from Songs ("Save to Lessons", with the tune's tempo and the grips set on its chords).
   Each module opens on the map already set up: chords, changes and tunes open in Songs with the band,
   grips play when tapped. Placement rules: docs/FEATURE-ROADMAP.md. Plan: docs/INSTRUCTOR-PLAN.md. */
(function(){
'use strict';
if(!window.IA12_BOOK||!window.IA12_MAP)return;
const M=window.IA12_MAP;
const API='/api/lessons.php';
const B={open:false,pages:[],songs:{},v:null,teacher:null,page:null,loaded:false,err:''};
try{B.open=sessionStorage.getItem('ia12-book')==='1';}catch(e){}

/* ---------- look: a printed lesson sheet in Lead sheet colors, a little dimmed at night ---------- */
const css=`
body[data-book="1"] main.wrap>:not(.modebar):not(#bookView){display:none!important}
body[data-book="1"] .modetools{display:none}
#bookView{margin:6px 0 40px}
.lb-teachers{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px}
.lb-tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;padding:0 6px;margin:0;position:relative;z-index:1}
.lb-tabs::-webkit-scrollbar{display:none}
.lb-tabs button{appearance:none;flex:none;border:1px solid #E2D5C2;border-bottom:0;border-radius:9px 9px 0 0;background:#EDE3D3;color:#66564A;font:600 14px var(--f-body);padding:8px 14px 9px;cursor:pointer;position:relative;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-height:40px}
.lb-tabs button[aria-selected="true"]{background:#FFFCF6;color:#2A1E17;margin-bottom:-1px}
.lb-tabs small{font:600 11.5px var(--f-mono);color:#8A7766;margin-right:3px}
.lb-own{margin:14px 0 0;display:flex;justify-content:flex-end}
.lbsave{position:fixed;z-index:60;inset:0;background:rgba(0,0,0,.35);display:grid;place-items:center;padding:14px}
.lbsave form{background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius-card);padding:18px;width:min(420px,100%);display:flex;flex-direction:column;gap:12px;box-shadow:0 16px 48px rgba(0,0,0,.3)}
.lbsave h2{font:800 20px var(--f-display);margin:0}.lbsave label{display:flex;flex-direction:column;gap:4px;font:600 13px var(--f-body);color:var(--ink-soft)}
.lbsave input,.lbsave select{font:400 15px var(--f-body);color:var(--ink);background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:8px 10px}
.lbsave .row{display:flex;gap:8px;justify-content:flex-end}.lbsave p{margin:0;color:var(--muted);font-size:13.5px}
.lbtoast{position:fixed;z-index:61;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ink);color:var(--bg);padding:10px 16px;border-radius:999px;font:600 14px var(--f-body);box-shadow:0 8px 24px rgba(0,0,0,.3)}
.lb-tabs .dot,.modenav .lbdot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--accent);margin-left:7px;vertical-align:middle}
.lb-paper{background:#FFFCF6;color:#2A1E17;border:1px solid #E2D5C2;border-radius:4px 8px 8px 8px;box-shadow:0 1px 0 #E2D5C2,0 14px 34px -22px rgba(42,30,23,.55);padding:28px clamp(16px,4vw,44px) 30px;max-width:900px}
html[data-theme="dark"] .lb-paper,html[data-theme="dark"] .lb-tabs button[aria-selected="true"]{background:#EFE7DA}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .lb-paper,html:not([data-theme="light"]) .lb-tabs button[aria-selected="true"]{background:#EFE7DA}}
.lb-paper h2{font:800 clamp(24px,3.4vw,32px)/1.15 var(--f-display);letter-spacing:-.02em;margin:0}
.lb-meta{color:#6F5F52;font-size:14px;margin:4px 0 0;padding:0 0 12px;border-bottom:2px solid #2A1E17}
.lb-mod{padding:16px 0;border-bottom:1px solid #E2D5C2}
.lb-mod:last-child{border-bottom:0}
.lb-mod h3{font:700 17px var(--f-body);margin:0 0 8px}
.lb-mod .k{font:700 12px var(--f-body);color:#A9501F;letter-spacing:.01em;margin:0 0 4px}
.lb-text{white-space:pre-wrap;line-height:1.6;margin:0;font-size:16.5px}
.lb-syms{display:flex;flex-wrap:wrap;gap:6px 18px;font:500 24px/1.2 'Oswald',var(--f-display);margin:2px 0 10px}
.lb-bars{display:grid;grid-template-columns:repeat(4,1fr);border-left:2px solid #2A1E17;margin:4px 0 12px}
.lb-bars span{border-right:2px solid #2A1E17;padding:8px 8px 10px;font:500 20px/1.2 'Oswald',var(--f-display);min-height:44px;display:flex;gap:10px;flex-wrap:wrap;border-bottom:1px solid #E2D5C2}
@media (max-width:600px){.lb-bars span{font-size:17px;padding:6px 5px}}
.lb-btn{appearance:none;display:inline-flex;align-items:center;gap:8px;border:1px solid #A9501F;background:#A9501F;color:#fff;border-radius:10px;padding:9px 16px;min-height:42px;font:700 15px var(--f-body);cursor:pointer;text-decoration:none}
.lb-btn.ghost{background:none;color:#2A1E17;border-color:#D2C3AE}
.lb-grips{display:flex;flex-wrap:wrap;gap:12px}
.lb-grip{appearance:none;border:1px solid #E2D5C2;background:#F7F1E7;border-radius:10px;padding:8px 10px 6px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:#2A1E17;font:600 13.5px var(--f-body);min-width:110px}
.lb-grip:hover{border-color:#A9501F}
.lb-grip svg{width:96px;height:auto}
.lb-task{display:flex;gap:12px;align-items:flex-start;cursor:pointer}
.lb-task input{width:22px;height:22px;margin:2px 0 0;accent-color:#2E6B5A;flex:none}
.lb-task .sub{display:block;color:#6F5F52;font-size:14px;margin-top:2px}
.lb-task.done .t{text-decoration:line-through;text-decoration-color:#2E6B5A}
.lb-empty{max-width:620px}
.lb-note{color:#6F5F52;font-size:13.5px;margin:6px 0 0}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
if(!document.querySelector('link[href*="family=Oswald"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Oswald:wght@500;600&display=swap';document.head.appendChild(l);}

const view=document.createElement('section');view.id='bookView';view.setAttribute('aria-label','Lessons');view.hidden=true;
const bar=document.querySelector('main.wrap .modebar');bar.after(view);
const nav=document.getElementById('views');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hasNew=()=>B.pages.some(p=>p.new);

/* ---------- the tab in the section switch ---------- */
function tab(){
  let b=nav.querySelector('[data-book]');
  if(!b){b=document.createElement('button');b.type='button';b.dataset.book='1';nav.appendChild(b);}
  b.innerHTML='Lessons'+(hasNew()?'<span class="lbdot" aria-label="new"></span>':'');
  b.setAttribute('aria-pressed',B.open);
  if(B.open)nav.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed','false'));
}
new MutationObserver(()=>{if(!nav.querySelector('[data-book]'))tab();else if(B.open&&nav.querySelector('[data-view][aria-pressed="true"]'))tab();}).observe(nav,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']});
nav.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.book){setOpen(true);return;}
  if(b.dataset.view&&B.open){setOpen(false);}
},true);
function setOpen(o){
  B.open=o;try{sessionStorage.setItem('ia12-book',o?'1':'0');}catch(e){}
  document.body.dataset.book=o?'1':'';view.hidden=!o;
  if(o){const t=document.getElementById('mapTitle');if(t)t.textContent='Lessons';if(!B.loaded)load();else draw();}
  else M.render();
  tab();
}

/* ---------- data ---------- */
function load(){
  return fetch(API,{credentials:'same-origin',cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(j=>{
    B.pages=j.pages||[];B.songs=j.songs||{};B.v=j.v;B.loaded=true;B.err='';
    const ts=[...new Set(B.pages.map(p=>p.teacher_id))];
    if(!ts.includes(B.teacher))B.teacher=ts[0]||null;
    if(!B.pages.some(p=>p.id===B.page))B.page=null;
    tab();if(B.open)draw();
  }).catch(()=>{B.err='Your lessons couldn\u2019t load. Check your connection; it tries again in a moment.';if(B.open)draw();});
}
function poll(){
  if(document.hidden)return;
  fetch(API+'?v=1',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.v!==B.v)load();}).catch(()=>{});
}
setInterval(poll,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});
function post(body){return fetch(API,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(r=>r.ok).catch(()=>false);}

/* ---------- chord symbols as a teacher writes them -> the iReal chord text the map reads ---------- */
function irealSym(s){
  const m=String(s).trim().match(/^([A-Ga-g][b#\u266d\u266f]?)(.*?)(?:\/([A-Ga-g][b#\u266d\u266f]?))?$/);if(!m)return null;
  const root=m[1][0].toUpperCase()+m[1].slice(1).replace('\u266d','b').replace('\u266f','#');
  let q=m[2].replace(/\s+/g,'');
  q=q.replace(/^(maj|Maj|MA|M|\u0394|\u25b3)(?=7|9|11|13|$)/,'^').replace(/^\^$/,'')
     .replace(/^(min|mi|m|-)(maj|M|\^|\u0394)7/,'-^7')
     .replace(/^(m7b5|m7\u266d5|min7b5|\u00f8|\u00f87|h7|h)$/,'h7')
     .replace(/^(min|mi|m)(?!aj)/,'-')
     .replace(/^(dim|\u00b0|o)7$/,'o7').replace(/^(dim|\u00b0)$/,'o')
     .replace(/^(aug|\+)$/,'+').replace(/^(aug|\+)7$/,'7#5')
     .replace(/\u266d/g,'b').replace(/\u266f/g,'#');
  if(q==='^')q='^7';
  return root+q+(m[3]?'/'+m[3][0].toUpperCase()+m[3].slice(1).replace('\u266d','b').replace('\u266f','#'):'');
}
const splitSyms=t=>String(t||'').split(/[\s,]+/).filter(Boolean);
function keyFrom(sym){const m=String(sym||'').match(/^([A-G][b#]?)(-)?/);return m?m[1]+(m[2]?'-':''):'C';}
function chartFrom(text){
  // "| Bb7 | Eb7 | Bb7 F7 |" (any line breaks) -> bars of iReal chord text
  return String(text||'').split(/[|\n]+/).map(b=>splitSyms(b).map(irealSym).filter(Boolean)).filter(b=>b.length);
}
/* Open a chart in Songs with the band, through the map's own iReal reader, so it plays like any imported song. */
function openChart(title,bars,key,style,bpm){
  if(!bars.length)return;
  const chart='*A[T44'+bars.map(b=>b.join(' ')).join(' |')+' Z';
  const link='irealb://'+encodeURIComponent([title,'Lesson book','',style||'Medium Swing',key||keyFrom(bars[0][0]),'','1r34LbKcu7'+IREAL.unscramble(chart),'',bpm||0,0].join('='));
  const r=M.importSongs(link);
  if(!r.songs.length){alert('That chart couldn\u2019t be read. Ask your teacher to check the chord symbols.');return;}
  openSong(r.songs[0].id,bpm);
}
function openSong(id,bpm){
  setOpen(false);
  M.act({view:'song'},{});M.act({song:id},{});
  if(bpm>=40){M.state.bpm=bpm;M.save();M.render();}
  window.scrollTo({top:0,behavior:'smooth'});
  return id;
}
function openLink(link,bpm){
  const r=M.importSongs(link);
  if(!r.songs.length){alert('That iReal Pro link couldn\u2019t be read.');return null;}
  return openSong(r.songs[0].id,bpm);
}
/* ---------- grips for a tune's chords: "Bb13: 10 x 10 10 11 x", matched to the song's chords by their place in the key,
   so they still fit when the song is in another key (the map moves each grip to the new root) ---------- */
const PCS={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function rootPc(r){r=String(r||'').replace('\u266d','b').replace('\u266f','#');const m=r.match(/^([A-Ga-g])([b#]*)/);if(!m)return null;let p=PCS[m[1].toUpperCase()];for(const a of m[2])p+=a==='#'?1:-1;return (p%12+12)%12;}
function chordKey(name){const sym=irealSym(String(name).replace(/\u266d/g,'b').replace(/\u266f/g,'#'));if(!sym)return null;const m=sym.match(/^([A-G][b#]?)([^/]*)/);return {pc:rootPc(m[1]),q:m[2].toLowerCase()};}
/* the family of a quality, so a teacher's "Bb13" grip lands on the chart's "Bb7" bar: dominant, major, minor, half-diminished, diminished */
function fam(q){q=q.replace(/^maj/,'^');
  if(/^h|ø/.test(q))return 'h';if(/^o|^dim/.test(q))return 'o';
  if(/^-|^m(?!aj)/.test(q))return 'm';if(/^\^|^6|^add|^$/.test(q))return 'M';return 'D';}
function applyGrips(songId,m,page){
  const sg=M.songForLesson&&M.songForLesson();if(!sg||sg.id!==songId)return 0;
  const kp=rootPc(m.key)??rootPc(sg.key),cp=rootPc(sg.key);if(kp==null||cp==null)return 0;
  const chords=sg.chords.map(c=>{const k=chordKey(c.name);return k&&{i:c.i,q:k.q,f:fam(k.q),rel:((k.pc-cp)%12+12)%12};}).filter(Boolean);
  const grips=String(m.grips||'').split('\n').map(parseGrip).filter(Boolean).map(g=>{const k=chordKey(g.name.trim().split(/\s+/)[0]);return k&&{fr:g.fr,pc:k.pc,q:k.q,f:fam(k.q),rel:((k.pc-kp)%12+12)%12};}).filter(Boolean);
  const got=new Map();
  /* exact chord first (same root in the key and same quality), then same family (13 on a 7), then the same root alone */
  [(g,c)=>c.q===g.q,(g,c)=>c.f===g.f,()=>true].forEach(same=>grips.forEach(g=>chords.forEach(c=>{
    if(!got.has(c.i)&&c.rel===g.rel&&same(g,c))got.set(c.i,{i:c.i,fr:g.fr,pc:(((g.pc+cp-kp)%12)+12)%12});})));
  if(got.size)M.setSongGrips(songId,[...got.values()],page?(page.title+(page.date?', '+fmtDate(page.date,1):'')):'');
  return got.size;
}

/* ---------- Save to Lessons: the tune open in Songs, its tempo and the grips on its chords become a lesson ---------- */
function toast(t){const d=document.createElement('div');d.className='lbtoast';d.setAttribute('role','status');d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),3200);}
window.IA12_SAVE_LESSON=()=>{
  const sg=M.songForLesson&&M.songForLesson();if(!sg)return;
  const own=B.pages.filter(p=>p.own);
  const today=new Date();const iso=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  const grips=sg.chords.filter(c=>c.fr).map(c=>`${c.name}: ${c.fr.map(f=>f<0?'x':f).join(' ')}`).join('\n');
  const ov=document.createElement('div');ov.className='lbsave';
  ov.innerHTML=`<form><h2>Save to Lessons</h2><p>${esc(sg.title)} at ${sg.bpm} bpm${grips?`, with your grips for ${sg.chords.filter(c=>c.fr).length} chord${sg.chords.filter(c=>c.fr).length>1?'s':''}`:''}.</p>
    ${own.length?`<label>Add it to<select name="to"><option value="">A new lesson</option>${own.map(p=>`<option value="${p.id}">${esc(fmtDate(p.date,1)+' \u00b7 '+p.title)}</option>`).join('')}</select></label>`:''}
    <label class="nw">Lesson title<input name="title" maxlength="120" value="${esc('Lesson: '+sg.title)}"></label>
    <label class="nw">Lesson date<input type="date" name="date" value="${iso}" max="${iso}"></label>
    <div class="row"><button type="button" class="lb-btn ghost" data-x="1">Cancel</button><button class="lb-btn">Save</button></div></form>`;
  document.body.appendChild(ov);
  const f=ov.querySelector('form'),close=()=>ov.remove();
  const sel=f.querySelector('select');if(sel)sel.addEventListener('change',()=>f.querySelectorAll('.nw').forEach(x=>x.hidden=!!sel.value));
  ov.addEventListener('click',e=>{if(e.target===ov||e.target.dataset.x)close();});
  f.querySelector('input[name=title]').focus();
  f.addEventListener('submit',e=>{e.preventDefault();
    const mod={type:'tune',heading:'',title:sg.title,key:sg.key+(sg.mode==='minor'?'m':''),bpm:sg.bpm,grips,text:''};
    if(sg.book)mod.song=sg.id;else mod.link=sg.link;
    if(!mod.song&&!mod.link){alert('This tune can\u2019t be saved to a lesson yet.');return;}
    fetch(API,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({do:'add',to:sel&&sel.value?+sel.value:0,title:f.elements.title.value,date:f.elements.date.value,modules:[mod]})})
      .then(r=>r.ok?r.json():null).then(j=>{close();if(!j){alert('That didn\u2019t save. Check your connection and try again.');return;}
        B.page=j.id;load().then(()=>{const p=B.pages.find(x=>x.id===j.id);if(p){B.teacher=p.teacher_id;tab();}toast('Saved to Lessons: '+(p?p.title:''));});});
  });
};

/* ---------- grips: "Bb7 shell: 6 x 6 7 x x" -> a small chord diagram that plays when tapped ---------- */
function parseGrip(line){
  const i=line.lastIndexOf(':');const name=(i>=0?line.slice(0,i):'').trim();const rest=(i>=0?line.slice(i+1):line).trim();
  let parts=rest.split(/[\s,\-]+/).filter(Boolean);
  if(parts.length===1&&/^[0-9xX]{6}$/.test(parts[0]))parts=parts[0].split('');
  if(parts.length!==6)return null;
  const fr=parts.map(p=>/^[xX]$/.test(p)?-1:(/^\d{1,2}$/.test(p)&&+p<=24?+p:NaN));
  if(fr.some(isNaN))return null;
  return {name:name||rest,fr};
}
function gripSvg(fr){
  const on=fr.filter(f=>f>0),lo=on.length?Math.min(...on):1,hi=on.length?Math.max(...on):1;
  const first=hi<=4?1:lo,rows=Math.max(4,hi-first+1),W=96,x0=12,dx=(W-24)/5,y0=18,dy=18,H=y0+rows*dy+8;
  let s=`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
  if(first===1)s+=`<rect x="${x0}" y="${y0-3}" width="${dx*5}" height="3" fill="#2A1E17"/>`;
  else s+=`<text x="${x0+dx*5+5}" y="${y0+dy*0.7}" font-size="10" font-family="JetBrains Mono,monospace" fill="#6F5F52">${first}</text>`;
  for(let r=0;r<=rows;r++)s+=`<line x1="${x0}" x2="${x0+dx*5}" y1="${y0+r*dy}" y2="${y0+r*dy}" stroke="#B9A994" stroke-width="1"/>`;
  for(let c=0;c<6;c++)s+=`<line x1="${x0+c*dx}" x2="${x0+c*dx}" y1="${y0}" y2="${y0+rows*dy}" stroke="#66564A" stroke-width="1"/>`;
  fr.forEach((f,c)=>{const x=x0+c*dx;
    if(f<0)s+=`<text x="${x}" y="${y0-6}" text-anchor="middle" font-size="10" fill="#6F5F52">\u00d7</text>`;
    else if(f===0)s+=`<circle cx="${x}" cy="${y0-8}" r="3.5" fill="none" stroke="#2A1E17"/>`;
    else s+=`<circle cx="${x}" cy="${y0+(f-first+0.5)*dy}" r="6" fill="#2A1E17"/>`;});
  return s+'</svg>';
}
function play(fr){if(M.inst!=='guitar')return;try{M.strum(fr);}catch(e){}}

/* ---------- drawing ---------- */
function bpmLine(m){return [m.minutes?m.minutes+' min a day':'',m.bpm?'at '+m.bpm+' bpm':''].filter(Boolean).join(' \u00b7 ');}
function modHtml(m,p){
  const h=m.heading?`<h3>${esc(m.heading)}</h3>`:'';
  switch(m.type){
    case 'note':return h+`<p class="lb-text">${esc(m.text)}</p>`;
    case 'chords':{const s=splitSyms(m.chords);if(!s.length)return h;
      return h+`<div class="lb-syms">${s.map(esc).join('<span aria-hidden="true"></span>')}</div><button type="button" class="lb-btn ghost" data-lb="chords" data-m="${esc(m.id)}">\u25b6 Play these with the band</button>`;}
    case 'voicings':{const gs=String(m.grips||'').split('\n').map(parseGrip).filter(Boolean);if(!gs.length)return h+`<p class="lb-text">${esc(m.grips)}</p>`;
      return h+`<div class="lb-grips">${gs.map((g,i)=>`<button type="button" class="lb-grip" data-lb="grip" data-m="${esc(m.id)}" data-g="${i}" title="Tap to hear it">${gripSvg(g.fr)}<span>${esc(g.name)}</span></button>`).join('')}</div><p class="lb-note">Frets from the low E string. Tap a grip to hear it.</p>`;}
    case 'changes':{const bars=chartFrom(m.chart);if(!bars.length)return h;
      const raw=String(m.chart||'').split(/[|\n]+/).map(b=>splitSyms(b)).filter(b=>b.length);
      return h+`<p class="k">${esc([m.key?'Key of '+m.key.replace(/m$|-$/,' minor'):'',m.style,m.bpm?m.bpm+' bpm':''].filter(Boolean).join(' \u00b7 '))}</p><div class="lb-bars">${raw.map(b=>`<span>${b.map(esc).join(' ')}</span>`).join('')}</div><button type="button" class="lb-btn" data-lb="changes" data-m="${esc(m.id)}">\u25b6 Play in Songs</button>`;}
    case 'tune':{const t=m.song?B.songs[m.song]:(m.link?(()=>{try{return IREAL.parseLink(IREAL.findLinks(m.link)[0]).songs[0].title;}catch(e){return 'iReal Pro tune';}})():'');if(!t&&!m.text)return h;
      const gs=String(m.grips||'').split('\n').map(parseGrip).filter(Boolean);
      return h+(t?`<div class="lb-syms" style="font-size:26px">${esc(m.title||t)}</div>`:'')+(m.text?`<p class="lb-text">${esc(m.text)}</p>`:'')
        +(gs.length?`<p class="k" style="margin-top:8px">Grips for this tune${m.key?' (key of '+esc(m.key)+')':''}</p><div class="lb-grips">${gs.map((g,i)=>`<button type="button" class="lb-grip" data-lb="grip" data-m="${esc(m.id)}" data-g="${i}" title="Tap to hear it">${gripSvg(g.fr)}<span>${esc(g.name)}</span></button>`).join('')}</div>`:'')
        +(t?`<p style="margin:12px 0 0"><button type="button" class="lb-btn" data-lb="tune" data-m="${esc(m.id)}">\u25b6 Open in Songs${gs.length?' with these grips':''}${m.bpm?' at '+m.bpm+' bpm':''}</button></p>`:'');}
    case 'practice':{const done=!!p.done[m.id];
      return h+`<label class="lb-task${done?' done':''}"><input type="checkbox" data-lb="check" data-m="${esc(m.id)}" ${done?'checked':''}><span><span class="t">${esc(m.task||'Practice item')}</span>${bpmLine(m)?`<span class="sub">${esc(bpmLine(m))}</span>`:''}</span></label>`;}
    case 'video':return h+(m.text?`<p class="lb-text">${esc(m.text)}</p>`:'')+(m.url?`<p style="margin:10px 0 0"><a class="lb-btn ghost" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${/youtu\.?be/.test(m.url)?'\u25b6 Watch on YouTube':'Open the link'}</a></p>`:'');
  }
  return '';
}
function draw(){
  if(!B.loaded){view.innerHTML=`<p class="muted">${esc(B.err||'Opening your lessons\u2026')}</p>`;return;}
  const teachers=[...new Map(B.pages.map(p=>[p.teacher_id,p.teacher])).entries()];
  if(!B.pages.length){view.innerHTML=`<div class="lb-paper lb-empty"><h2>Your lessons</h2><p class="lb-meta">Nothing here yet</p><p class="lb-text" style="margin-top:14px">Each lesson is a page here, by date: the tunes and changes to play with the band, the exact grips to use, and practice to tick off. If your teacher is on In All Twelve, their lessons show up here by themselves. If not, add your own: open the tune in Songs, set the grips your teacher gave you with <b>My grip</b> on each chord, then press <b>Save to Lessons</b>.</p></div>`;return;}
  const pages=B.pages.filter(p=>p.teacher_id===B.teacher).slice().reverse();   // oldest on the left, like a binder
  let cur=pages.find(p=>p.id===B.page)||pages[pages.length-1];B.page=cur.id;
  const wasNew=cur.new;if(wasNew){cur.new=false;post({do:'seen',id:cur.id});}
  view.innerHTML=(teachers.length>1?`<div class="lb-teachers seg" role="group" aria-label="Teacher">${teachers.map(([id,n])=>`<button type="button" data-lb="teacher" data-t="${id}" aria-pressed="${id===B.teacher}">${esc(n)}</button>`).join('')}</div>`:'')
    +`<div class="lb-tabs" role="tablist" aria-label="Lessons">${pages.map(p=>`<button type="button" role="tab" data-lb="page" data-p="${p.id}" aria-selected="${p.id===cur.id}"><small>${esc(fmtDate(p.date,1))}</small> ${esc(p.title)}${p.new?'<span class="dot" aria-label="new"></span>':''}</button>`).join('')}</div>`
    +`<article class="lb-paper" role="tabpanel"><h2>${esc(cur.title)}</h2><p class="lb-meta">${esc(cur.teacher)} \u00b7 ${esc(fmtDate(cur.date))}${cur.updated&&cur.updated>cur.date?' \u00b7 updated '+esc(fmtDate(cur.updated)):''}</p>`
    +cur.modules.map(m=>{const x=modHtml(m,cur);return x?`<div class="lb-mod">${x}</div>`:'';}).join('')
    +(cur.own?`<div class="lb-own"><button type="button" class="lb-btn ghost" data-lb="delete">Delete this lesson</button></div>`:'')+`</article>`;
  const sel=view.querySelector('.lb-tabs [aria-selected="true"]');if(sel)sel.scrollIntoView({block:'nearest',inline:'nearest'});
  if(wasNew)tab();
}
function fmtDate(d,short){if(!d)return '';const t=new Date(String(d).length===10?d+'T12:00':String(d).replace(' ','T'));return isNaN(t)?'':t.toLocaleDateString(undefined,short?{month:'short',day:'numeric'}:{month:'short',day:'numeric',year:'numeric'});}

view.addEventListener('click',e=>{
  const b=e.target.closest('[data-lb]');if(!b||b.dataset.lb==='check')return;
  const cur=B.pages.find(p=>p.id===B.page);const m=cur&&cur.modules.find(x=>x.id===b.dataset.m);
  switch(b.dataset.lb){
    case 'teacher':B.teacher=+b.dataset.t;B.page=null;draw();break;
    case 'page':B.page=+b.dataset.p;draw();break;
    case 'grip':{const g=String(m.grips||'').split('\n').map(parseGrip).filter(Boolean)[+b.dataset.g];if(g)play(g.fr);break;}
    case 'chords':{const s=splitSyms(m.chords).map(irealSym).filter(Boolean);openChart(cur.title+(m.heading?': '+m.heading:''),s.map(x=>[x]),keyFrom(s[0]),'Medium Swing',0);break;}
    case 'changes':{const k=String(m.key||'').trim().replace(/\s*(minor|min|m)$/i,'-').replace(/^([a-g])/,x=>x.toUpperCase());openChart(m.heading||cur.title,chartFrom(m.chart),k||undefined,m.style,m.bpm);break;}
    case 'tune':{let id=null;
      if(m.song)id=openSong(m.song,m.bpm);else if(m.link)id=openLink(m.link,m.bpm);
      if(id&&m.grips)applyGrips(id,m,cur);break;}
    case 'delete':if(cur&&cur.own&&confirm('Delete \u201c'+cur.title+'\u201d? This can\u2019t be undone.'))post({do:'delete',id:cur.id}).then(()=>{B.page=null;load();});break;
  }
});
view.addEventListener('change',e=>{
  const c=e.target;if(c.dataset.lb!=='check')return;
  const cur=B.pages.find(p=>p.id===B.page);if(!cur)return;
  if(c.checked)cur.done[c.dataset.m]=new Date().toISOString();else delete cur.done[c.dataset.m];
  c.closest('.lb-task').classList.toggle('done',c.checked);
  post({do:'check',id:cur.id,module:c.dataset.m,done:c.checked}).then(ok=>{if(!ok){c.checked=!c.checked;c.closest('.lb-task').classList.toggle('done',c.checked);}});
});

/* voice: "open my lessons" (the command list in app.html can call window.IA12_BOOK_OPEN) */
window.IA12_BOOK_OPEN=()=>{setOpen(true);return 'Lessons';};

tab();load();if(B.open)setOpen(true);
})();
