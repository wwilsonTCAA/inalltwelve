/* In All Twelve: the student's Lesson book, a section of the fretboard map.
   Loaded by chord-map/index.php only for a student linked to a teacher, after the main script, so it can use
   the map's own functions through window.IA12_MAP (set at the end of the main script). It adds a "Lesson book"
   tab to the section switch; the pages come from api/lessons.php and are written by the teacher on /lesson.php.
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

const view=document.createElement('section');view.id='bookView';view.setAttribute('aria-label','Lesson book');view.hidden=true;
const bar=document.querySelector('main.wrap .modebar');bar.after(view);
const nav=document.getElementById('views');
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hasNew=()=>B.pages.some(p=>p.new);

/* ---------- the tab in the section switch ---------- */
function tab(){
  let b=nav.querySelector('[data-book]');
  if(!b){b=document.createElement('button');b.type='button';b.dataset.book='1';nav.appendChild(b);}
  b.innerHTML='Lesson book'+(hasNew()?'<span class="lbdot" aria-label="new"></span>':'');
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
  if(o){const t=document.getElementById('mapTitle');if(t)t.textContent='Lesson book';if(!B.loaded)load();else draw();}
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
  }).catch(()=>{B.err='Your lesson book couldn\u2019t load. Check your connection; it tries again in a moment.';if(B.open)draw();});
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
}
function openLink(link,bpm){
  const r=M.importSongs(link);
  if(!r.songs.length){alert('That iReal Pro link couldn\u2019t be read.');return;}
  openSong(r.songs[0].id,bpm);
}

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
      return h+(t?`<div class="lb-syms" style="font-size:26px">${esc(t)}</div>`:'')+(m.text?`<p class="lb-text">${esc(m.text)}</p>`:'')+(t?`<p style="margin:10px 0 0"><button type="button" class="lb-btn" data-lb="tune" data-m="${esc(m.id)}">\u25b6 Open in Songs${m.bpm?' at '+m.bpm+' bpm':''}</button></p>`:'');}
    case 'practice':{const done=!!p.done[m.id];
      return h+`<label class="lb-task${done?' done':''}"><input type="checkbox" data-lb="check" data-m="${esc(m.id)}" ${done?'checked':''}><span><span class="t">${esc(m.task||'Practice item')}</span>${bpmLine(m)?`<span class="sub">${esc(bpmLine(m))}</span>`:''}</span></label>`;}
    case 'video':return h+(m.text?`<p class="lb-text">${esc(m.text)}</p>`:'')+(m.url?`<p style="margin:10px 0 0"><a class="lb-btn ghost" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${/youtu\.?be/.test(m.url)?'\u25b6 Watch on YouTube':'Open the link'}</a></p>`:'');
  }
  return '';
}
function draw(){
  if(!B.loaded){view.innerHTML=`<p class="muted">${esc(B.err||'Opening your lesson book\u2026')}</p>`;return;}
  const teachers=[...new Map(B.pages.map(p=>[p.teacher_id,p.teacher])).entries()];
  if(!B.pages.length){view.innerHTML=`<div class="lb-paper lb-empty"><h2>Your lesson book</h2><p class="lb-meta">Nothing here yet</p><p class="lb-text" style="margin-top:14px">When your teacher writes a lesson for you, it shows up here as a page: chords and grips to learn, changes and tunes to play with the band, and practice to tick off.</p></div>`;return;}
  const pages=B.pages.filter(p=>p.teacher_id===B.teacher).slice().reverse();   // oldest on the left, like a binder
  let cur=pages.find(p=>p.id===B.page)||pages[pages.length-1];B.page=cur.id;
  const wasNew=cur.new;if(wasNew){cur.new=false;post({do:'seen',id:cur.id});}
  view.innerHTML=(teachers.length>1?`<div class="lb-teachers seg" role="group" aria-label="Teacher">${teachers.map(([id,n])=>`<button type="button" data-lb="teacher" data-t="${id}" aria-pressed="${id===B.teacher}">${esc(n)}</button>`).join('')}</div>`:'')
    +`<div class="lb-tabs" role="tablist" aria-label="Lessons">${pages.map(p=>`<button type="button" role="tab" data-lb="page" data-p="${p.id}" aria-selected="${p.id===cur.id}">${esc(p.title)}${p.new?'<span class="dot" aria-label="new"></span>':''}</button>`).join('')}</div>`
    +`<article class="lb-paper" role="tabpanel"><h2>${esc(cur.title)}</h2><p class="lb-meta">${esc(cur.teacher)} \u00b7 ${esc(fmtDate(cur.date))}${cur.updated&&cur.updated>cur.date?' \u00b7 updated '+esc(fmtDate(cur.updated)):''}</p>`
    +cur.modules.map(m=>{const x=modHtml(m,cur);return x?`<div class="lb-mod">${x}</div>`:'';}).join('')+`</article>`;
  const sel=view.querySelector('.lb-tabs [aria-selected="true"]');if(sel)sel.scrollIntoView({block:'nearest',inline:'nearest'});
  if(wasNew)tab();
}
function fmtDate(d){if(!d)return '';const t=new Date(String(d).replace(' ','T'));return isNaN(t)?'':t.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});}

view.addEventListener('click',e=>{
  const b=e.target.closest('[data-lb]');if(!b||b.dataset.lb==='check')return;
  const cur=B.pages.find(p=>p.id===B.page);const m=cur&&cur.modules.find(x=>x.id===b.dataset.m);
  switch(b.dataset.lb){
    case 'teacher':B.teacher=+b.dataset.t;B.page=null;draw();break;
    case 'page':B.page=+b.dataset.p;draw();break;
    case 'grip':{const g=String(m.grips||'').split('\n').map(parseGrip).filter(Boolean)[+b.dataset.g];if(g)play(g.fr);break;}
    case 'chords':{const s=splitSyms(m.chords).map(irealSym).filter(Boolean);openChart(cur.title+(m.heading?': '+m.heading:''),s.map(x=>[x]),keyFrom(s[0]),'Medium Swing',0);break;}
    case 'changes':{const k=String(m.key||'').trim().replace(/\s*(minor|min|m)$/i,'-').replace(/^([a-g])/,x=>x.toUpperCase());openChart(m.heading||cur.title,chartFrom(m.chart),k||undefined,m.style,m.bpm);break;}
    case 'tune':if(m.song)openSong(m.song,m.bpm);else if(m.link)openLink(m.link,m.bpm);break;
  }
});
view.addEventListener('change',e=>{
  const c=e.target;if(c.dataset.lb!=='check')return;
  const cur=B.pages.find(p=>p.id===B.page);if(!cur)return;
  if(c.checked)cur.done[c.dataset.m]=new Date().toISOString();else delete cur.done[c.dataset.m];
  c.closest('.lb-task').classList.toggle('done',c.checked);
  post({do:'check',id:cur.id,module:c.dataset.m,done:c.checked}).then(ok=>{if(!ok){c.checked=!c.checked;c.closest('.lb-task').classList.toggle('done',c.checked);}});
});

/* voice: "open my lesson book" (the command list in app.html can call window.IA12_BOOK_OPEN) */
window.IA12_BOOK_OPEN=()=>{setOpen(true);return 'Lesson book';};

tab();load();if(B.open)setOpen(true);
})();
