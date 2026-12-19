/* In All Twelve: record yourself over the band (docs/RECORDING-PLAN.md).
   Press Record on a song: the band starts from the top and the take records two things side by side, never mixed:
   the microphone (left channel) and the band, taken straight from the app's own sound, not through the microphone
   (right channel). Afterwards the two are lined up and mixed on playback (assets/take-player.js), so the band
   sounds clean and the player can set the balance. Takes are kept in the account (api/takes.php): private to the
   owner, and to a teacher only once the owner shares one. Site admins can't play other people's takes.
   Who can record: api/takes.php answers `can` (RECORD_FOR in app/config.php: admins first).
   The main script builds it with makeRecorder({...}) and puts REC.html() in the song panel. */
window.makeRecorder=function(E){
'use strict';
const {esc}=E;
const KEY='iat-rec-v1';
let P={dev:'',mon:false,open:true,all:false};
try{Object.assign(P,JSON.parse(localStorage.getItem(KEY)||'{}')||{});}catch(e){}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(P));}catch(e){}};
const MAX_SECS=20*60;
const R={on:false,starting:false,stream:null,rec:null,chunks:[],nodes:null,t0:0,timer:null,lag:0,song:null,msg:'',err:false,meter:0};
const L={song:null,loading:false,items:[],can:false,teacher:[],used:0,room:0,saving:null,failed:null};
const BUF=new Map();     // decoded takes, newest few
const PLAY={id:0,timer:null};
let devices=[];

/* ---------- styles ---------- */
const css=`
.recbox{border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:10px}
.recbox[hidden]{display:none}
.recbox .rrow{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.recbox h4{margin:0;font:700 14px var(--f-body);color:var(--ink)}
.recbtn{display:inline-flex;align-items:center;gap:8px}
.recbtn i{width:10px;height:10px;border-radius:50%;background:var(--borrow);display:inline-block}
.btn.recbtn.on{background:var(--borrow);border-color:var(--borrow);color:#fff}
.btn.recbtn.on i{background:#fff;border-radius:2px}
.recclock{font:600 13px var(--f-mono);color:var(--borrow);min-width:44px}
.recmeter{width:90px;height:8px;border-radius:4px;background:var(--line);overflow:hidden}
.recmeter b{display:block;height:100%;width:0;background:var(--ok);transition:width .08s}
.recmeter.hot b{background:var(--borrow)}
.recbox select{font:500 13px var(--f-body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:5px 8px;max-width:240px}
.recbox .rnote{font-size:12.5px;color:var(--muted);margin:0}
.recbox .rmsg{font-size:13px;color:var(--ink-soft)}.recbox .rmsg.err{color:var(--borrow)}
.takes{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.take{border:1px solid var(--line);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:8px}
.take .th{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.take .tplay{appearance:none;width:34px;height:34px;border-radius:50%;border:1px solid var(--ink);background:var(--ink);color:var(--surface);font-size:13px;cursor:pointer;flex:0 0 auto}
.take .tname{font:600 13.5px var(--f-body);color:var(--ink)}
.take .tmeta{font-size:12.5px;color:var(--muted)}
.take .tmore{margin-left:auto}
.take .tseek{flex:1 1 160px;accent-color:var(--accent)}
.take .tmix{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:13px;color:var(--ink-soft)}
.take .tmix label{display:flex;align-items:center;gap:6px}
.take .tmix input[type=range]{width:100px;accent-color:var(--accent)}
.take .tmix .nv{font:500 12px var(--f-mono);min-width:56px}
#songPanel.folded .recbox:not(.live){display:none}
@media (pointer:coarse){.take .tplay{width:44px;height:44px}}
`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- helpers ---------- */
const mmss=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const when=ms=>{try{return new Date(ms).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});}catch(e){return '';}};
function pickMime(){
  const M=window.MediaRecorder;if(!M)return null;
  // AAC in MP4 plays everywhere (Safari, Chrome, phones); Opus in WebM is the fallback for older Chrome and Firefox
  for(const m of ['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'])
    try{if(M.isTypeSupported(m))return m;}catch(e){}
  return '';
}
async function api(body,q){
  const r=await fetch('/api/takes.php'+(q||''),{method:'POST',credentials:'same-origin',
    headers:{'Content-Type':body instanceof Blob?'application/octet-stream':'application/json'},body:body instanceof Blob?body:JSON.stringify(body)});
  let j=null;try{j=await r.json();}catch(e){}
  if(!r.ok||!j||!j.ok){const e=new Error((j&&j.why)||('http '+r.status));e.have=j&&j.have;e.status=r.status;throw e;}
  return j;
}
function say(msg,err){R.msg=msg||'';R.err=!!err;const el=document.getElementById('recMsg');if(el){el.textContent=R.msg;el.classList.toggle('err',R.err);}}

/* ---------- the list of takes for the open song ---------- */
async function loadList(song,force){
  const id=P.all?'*':(song&&song.id)||'';
  if(!force&&(L.song===id||L.loading===id))return;
  L.loading=id;
  try{const r=await fetch('/api/takes.php?'+(P.all?'all=1':'song='+encodeURIComponent(id)),{credentials:'same-origin'});const j=await r.json();
    if(L.loading!==id)return;
    L.song=id;L.items=j.items||[];L.can=!!j.can;L.teacher=j.teacher||[];L.used=j.used||0;L.room=j.room||0;}
  catch(e){if(L.loading===id){L.song=id;L.items=[];}}
  if(L.loading===id)L.loading=false;
  const h=document.getElementById('recHelp');if(h)h.hidden=!L.can;
  paint();
}
function takeNo(t){const same=L.items.filter(x=>x.song===t.song).sort((a,b)=>a.id-b.id);return same.indexOf(t)+1;}

/* ---------- the panel ---------- */
function html(){
  const song=E.curSong();
  if(song)loadList(song);
  return `<div class="recbox${R.on?' live':''}" id="recBox"${L.can||R.on?'':' hidden'}>${inner()}</div>`;
}
function inner(){
  const song=E.curSong();if(!song)return '';
  const supported=!!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder);
  const devOpts=devices.length?devices.map(d=>`<option value="${esc(d.deviceId)}"${d.deviceId===P.dev?' selected':''}>${esc(d.label||'Microphone')}</option>`).join(''):'';
  const takes=L.items;
  const saving=L.saving?`<li class="take"><div class="th"><span class="tname">Saving your take\u2026 ${L.saving.pct|0}%</span></div></li>`:'';
  const failed=L.failed?`<li class="take"><div class="th"><span class="tname">Your last take wasn\u2019t saved</span><span class="tmeta">${esc(L.failed.why)}</span>
     <button type="button" class="btn ghost" data-rec="retry">Try again</button><button type="button" class="btn ghost" data-rec="dlfailed">Download it</button><button type="button" class="lnk" data-rec="dropfailed">Throw it away</button></div></li>`:'';
  return `
    <div class="rrow">
      <h4>Record yourself</h4>
      ${supported?`<button type="button" class="btn ghost recbtn${R.on?' on':''}" data-rec="${R.on?'stop':'start'}"${R.starting?' disabled':''}><i aria-hidden="true"></i>${R.on?'Stop and keep':R.starting?'Starting\u2026':'Record'}</button>`:''}
      ${R.on?`<span class="recclock" id="recClock">0:00</span><span class="recmeter" id="recMeter" aria-hidden="true"><b></b></span>`:''}
      ${supported?`<label class="rnote" style="display:flex;gap:6px;align-items:center">Microphone <select data-rec="dev" aria-label="Microphone"><option value="">Default microphone</option>${devOpts}</select></label>
      <label class="check"><input type="checkbox" data-rec="mon"${P.mon?' checked':''}> Hear myself</label>`:''}
      <button type="button" class="lnk" data-rec="open" aria-expanded="${P.open}">${P.open?'Hide takes':'Show takes'}${takes.length?` (${takes.length})`:''}</button>
      <span class="rmsg${R.err?' err':''}" id="recMsg" role="status">${esc(R.msg)}</span>
    </div>
    ${supported?'':'<p class="rnote">This browser can\u2019t record here. Try Chrome or Safari.</p>'}
    ${!R.on&&supported?`<p class="rnote">Wear headphones: the band goes into the take straight from the app, so the mic should hear only you. Use an audio interface, or on a Mac your iPhone (\u201ciPhone Microphone\u201d). Only you can hear your takes${L.teacher.length?', and your teacher if you share one':''}.</p>`:''}
    ${P.open?`<div class="rrow"><label class="check"><input type="checkbox" data-rec="all"${P.all?' checked':''}> Takes from every song</label>${L.room?`<span class="rnote">${(L.used/1048576).toFixed(L.used<10485760?1:0)} of ${(L.room/1048576).toFixed(0)} MB used</span>`:''}</div>
    <ul class="takes">${saving}${failed}${takes.map(takeHtml).join('')||(saving||failed?'':`<li class="rnote">No takes ${P.all?'yet':'of this song yet'}.</li>`)}</ul>`:''}`;
}
function takeHtml(t){
  const open=PLAY.open===t.id,playing=PLAY.id===t.id&&window.IA12_TAKE&&IA12_TAKE.playing();
  return `<li class="take" data-take="${t.id}">
    <div class="th">
      <button type="button" class="tplay" data-rec="play" aria-label="${playing?'Pause':'Play'} this take">${playing?'\u275a\u275a':'\u25b6'}</button>
      <span><span class="tname">${P.all?esc(t.title||'Song')+' \u00b7 ':''}Take ${takeNo(t)}</span> <span class="tmeta">${esc(when(t.at))} \u00b7 ${mmss(t.secs)}${t.bpm?` \u00b7 ${t.bpm} BPM`:''}${t.key?` \u00b7 ${esc(t.key)}`:''}${t.shared?' \u00b7 shared with your teacher':''}</span></span>
      ${PLAY.id===t.id?`<input type="range" class="tseek" data-rec="seek" min="0" max="${Math.max(1,Math.round(t.secs))}" step="0.5" value="0" aria-label="Position in the take">`:''}
      <button type="button" class="lnk tmore" data-rec="more" aria-expanded="${open}">${open?'Close':'Mix and share'}</button>
    </div>
    ${open?`<div class="tmix">
      <label>You <input type="range" data-rec="g" min="0" max="1.5" step="0.05" value="${t.g}"></label>
      <label>Band <input type="range" data-rec="b" min="0" max="1.5" step="0.05" value="${t.b}"></label>
      <label title="Moves your part earlier or later against the band">Line up <input type="range" data-rec="nudge" min="-300" max="300" step="5" value="${t.nudge}"><span class="nv">${t.nudge>0?'+':''}${t.nudge} ms</span></label>
      <button type="button" class="btn ghost" data-rec="lineup">Line up for me</button>
      ${L.teacher.length?`<label class="check"><input type="checkbox" data-rec="share"${t.shared?' checked':''}> Share with ${esc(L.teacher.join(' and '))}</label>`:''}
      <button type="button" class="btn ghost" data-rec="dl">Download the mix</button>
      <button type="button" class="btn ghost danger" data-rec="del">${PLAY.del===t.id?'Press again to delete':'Delete'}</button>
    </div>`:''}
  </li>`;
}
function paint(){const box=document.getElementById('recBox');if(!box)return;box.hidden=!(L.can||R.on);box.classList.toggle('live',R.on);box.innerHTML=inner();}

/* ---------- microphones ---------- */
async function listDevices(){
  try{const all=await navigator.mediaDevices.enumerateDevices();devices=all.filter(d=>d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications');}catch(e){devices=[];}
  if(P.dev&&devices.length&&!devices.some(d=>d.deviceId===P.dev)&&devices.every(d=>d.label)){/* the kept microphone is gone: fall back to the default, keep the choice for when it's back */}
}
if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener)navigator.mediaDevices.addEventListener('devicechange',()=>{listDevices().then(paint);});
listDevices();

/* ---------- recording ---------- */
async function start(){
  if(R.on||R.starting)return;
  const song=E.curSong();if(!song){say('Open a song first.',true);return;}
  if(E.ytActive()){say('Recording works over the band, not over a YouTube recording. Close play along first.',true);return;}
  const mime=pickMime();
  if(mime===null||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!E.ensureAC()){say('This browser can\u2019t record here. Try Chrome or Safari.',true);return;}
  R.starting=true;say('');paint();
  const want={echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1};
  let stream=null;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:P.dev?Object.assign({deviceId:{exact:P.dev}},want):want});}
  catch(e){
    if(P.dev&&e&&(e.name==='OverconstrainedError'||e.name==='NotFoundError')){try{stream=await navigator.mediaDevices.getUserMedia({audio:want});say('That microphone isn\u2019t connected, so this take uses the default one.');}catch(e2){e=e2;}}
    if(!stream){R.starting=false;say(e&&e.name==='NotAllowedError'?'The microphone is blocked. Allow it in the browser\u2019s site settings, then try again.':'Couldn\u2019t open the microphone.',true);paint();return;}
  }
  await listDevices();
  E.micTake('record','the recorder',()=>{const was=R.on;stop(true);return was;});
  const AC=E.AC();
  if(!E.bandOn()){E.bandOn(true);say('The band is on for this take.');}
  // graph: mic -> left, band -> right, both into one recorder so they stay sample-locked
  const src=AC.createMediaStreamSource(stream);
  const merger=AC.createChannelMerger(2);
  const dest=AC.createMediaStreamDestination();dest.channelCount=2;
  src.connect(merger,0,0);
  const band=AC.createGain();band.channelCount=1;band.channelCountMode='explicit';band.connect(merger,0,1);E.tap(band,true);
  merger.connect(dest);
  const an=AC.createAnalyser();an.fftSize=1024;src.connect(an);
  const mon=AC.createGain();mon.gain.value=P.mon?1:0;src.connect(mon).connect(AC.destination);
  let rec;
  try{rec=new MediaRecorder(dest.stream,Object.assign({audioBitsPerSecond:192000},mime?{mimeType:mime}:{}));}
  catch(e){try{rec=new MediaRecorder(dest.stream);}catch(e2){cleanup({stream,src,merger,dest,band,an,mon});R.starting=false;E.micDrop('record');say('This browser can\u2019t record here. Try Chrome or Safari.',true);paint();return;}}
  R.nodes={stream,src,merger,dest,band,an,mon};R.stream=stream;R.rec=rec;R.chunks=[];R.song={id:song.id,title:song.title,key:E.keyName(),bpm:E.bpm()};
  // how late the microphone hears the player compared with the band leaving the app: the sound's trip out to the
  // speakers or headphones plus the trip back in from the microphone. Fine-tuned per take with "Line up".
  const tr=stream.getAudioTracks()[0];let inLat=0.01;try{const s=tr.getSettings();if(s&&s.latency>0&&s.latency<0.5)inLat=s.latency;}catch(e){}
  R.lag=Math.max(0,Math.min(0.6,(AC.outputLatency||0)+(AC.baseLatency||0)+inLat));
  rec.ondataavailable=e=>{if(e.data&&e.data.size)R.chunks.push(e.data);};
  rec.onstop=()=>finish();
  tr.addEventListener('ended',()=>{if(R.on){say('The microphone was disconnected, so the take stopped.',true);stop(true);}});
  rec.start(1000);R.t0=performance.now();R.on=true;R.starting=false;
  clearInterval(R.timer);R.timer=setInterval(tick,100);
  paint();
  await E.followStart();
  if(!E.followOn()&&R.on){say('The band didn\u2019t start, so nothing was recorded.',true);stop(false);}
}
function tick(){
  if(!R.on)return;const s=(performance.now()-R.t0)/1000;
  const c=document.getElementById('recClock');if(c)c.textContent=mmss(s);
  const an=R.nodes&&R.nodes.an;if(an){const d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);let pk=0;for(const v of d)pk=Math.max(pk,Math.abs(v));
    R.meter=Math.max(pk,R.meter*0.85);const m=document.getElementById('recMeter');if(m){m.firstChild.style.width=Math.min(100,Math.round(Math.sqrt(R.meter)*100))+'%';m.classList.toggle('hot',R.meter>0.95);}}
  if(s>=MAX_SECS){say('Takes stop at 20 minutes. This one was kept.');stop(true);}
}
function cleanup(n){
  if(!n)return;try{E.tap(n.band,false);}catch(e){}
  for(const k of ['src','merger','band','an','mon'])try{n[k]&&n[k].disconnect();}catch(e){}
  try{n.stream.getTracks().forEach(t=>t.stop());}catch(e){}
}
let keepIt=true;
function stop(keepTake){
  if(!R.on)return;R.on=false;keepIt=keepTake!==false;clearInterval(R.timer);R.timer=null;
  R.secs=(performance.now()-R.t0)/1000;
  try{if(R.rec.state!=='inactive')R.rec.stop();else finish();}catch(e){finish();}
  if(E.followOn())E.followStop();
  E.micDrop('record');
  paint();
}
function finish(){
  const n=R.nodes;R.nodes=null;cleanup(n);
  const chunks=R.chunks;R.chunks=[];if(!keepIt||!chunks.length)return;
  const type=(R.rec&&R.rec.mimeType)||(chunks[0]&&chunks[0].type)||'audio/webm';
  const blob=new Blob(chunks,{type});
  if(R.secs<2){say('That take was under two seconds, so it wasn\u2019t kept.');return;}
  upload({blob,secs:R.secs,lag:R.lag,song:R.song});
}

/* ---------- saving to the account: in pieces, so a big take never hits the server's upload limit ---------- */
async function upload(job){
  L.failed=null;L.saving={pct:0};paint();
  try{
    const s=await api({do:'start',song:job.song.id,title:job.song.title,mime:job.blob.type,secs:job.secs,bpm:job.song.bpm,key:job.song.key,lag:Math.round(job.lag*1000)});
    const id=s.id,size=job.blob.size,PIECE=1536*1024;let at=0,tries=0;
    while(at<size){
      try{const r=await api(job.blob.slice(at,at+PIECE),`?do=chunk&id=${id}&at=${at}`);at=r.have;tries=0;}
      catch(e){if(e.have!=null&&e.status===409){at=e.have;continue;}if(++tries>3)throw e;await new Promise(r=>setTimeout(r,800*tries));}
      L.saving.pct=Math.round(at/size*100);const el=document.querySelector('#recBox .takes .tname');if(el&&L.saving)el.textContent=`Saving your take\u2026 ${L.saving.pct}%`;
    }
    const d=await api({do:'done',id,secs:job.secs});
    L.saving=null;
    if(d.take){BUF.set(d.take.id,null);if(!P.all&&d.take.song!==L.song){}else L.items.unshift(d.take);}
    say('Take saved.');PLAY.open=d.take?d.take.id:0;
    if(d.take)decodeLater(d.take.id,job.blob);
  }catch(e){L.saving=null;L.failed={job,why:e.message||'The connection dropped.'};say('');}
  paint();
}
async function decodeLater(id,blob){try{const b=await IA12_TAKE.fromBlob(blob);cacheBuf(id,b);}catch(e){}}
function cacheBuf(id,b){BUF.delete(id);BUF.set(id,b);while(BUF.size>4)BUF.delete(BUF.keys().next().value);}
async function bufFor(t){
  const b=BUF.get(t.id);if(b)return b;
  const x=await IA12_TAKE.load('/api/takes.php?file='+t.id);cacheBuf(t.id,x);return x;
}

/* ---------- playing and mixing ---------- */
const opts=t=>({shift:(t.lag+t.nudge)/1000,g:t.g,b:t.b,onEnd:()=>{PLAY.id=0;clearInterval(PLAY.timer);paint();}});
async function play(t,from){
  if(R.on)return;
  if(PLAY.id===t.id&&IA12_TAKE.playing()&&from==null){PLAY.at=IA12_TAKE.pos();IA12_TAKE.stop();PLAY.paused=t.id;PLAY.id=0;paint();return;}
  if(E.followOn())E.followStop();
  say('Loading the take\u2026');
  let b;try{b=await bufFor(t);}catch(e){say('Couldn\u2019t load that take.',true);return;}
  say('');
  const at=from!=null?from:PLAY.paused===t.id?PLAY.at||0:0;PLAY.paused=0;
  IA12_TAKE.play(b,opts(t),at);PLAY.id=t.id;paint();
  clearInterval(PLAY.timer);PLAY.timer=setInterval(()=>{const s=document.querySelector(`.take[data-take="${t.id}"] .tseek`);if(s&&!s.matches(':active'))s.value=IA12_TAKE.pos();},250);
}
const saveT={};
function update(t){clearTimeout(saveT[t.id]);saveT[t.id]=setTimeout(()=>{api({do:'update',id:t.id,nudge:t.nudge,g:t.g,b:t.b,shared:t.shared}).then(j=>{if(j.take)Object.assign(t,{shared:j.take.shared});}).catch(()=>say('Couldn\u2019t save that change. Check your connection.',true));},500);}
async function download(t){
  say('Making the file\u2026');
  try{const b=await bufFor(t);const w=await IA12_TAKE.wav(b,opts(t));const a=document.createElement('a');a.href=URL.createObjectURL(w);
    a.download=`${(t.title||'Take').replace(/[\\/:*?"<>|]+/g,'')} take ${takeNo(t)}.wav`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('');}
  catch(e){say('Couldn\u2019t make the file.',true);}
}
async function lineup(t){
  say('Listening for where you and the band line up\u2026');
  try{const b=await bufFor(t);const s=IA12_TAKE.lineUp(b);
    if(s==null){say('Couldn\u2019t tell by ear (with headphones the mic hears no band to match). Use the Line up slider.',true);return;}
    t.nudge=Math.max(-300,Math.min(300,Math.round(s*1000-t.lag)));update(t);say(`Lined up: your part moved ${t.nudge>0?'+':''}${t.nudge} ms.`);paint();
    if(PLAY.id===t.id)play(t,IA12_TAKE.pos());}
  catch(e){say('Couldn\u2019t load that take.',true);}
}

/* ---------- events ---------- */
const byEl=el=>{const li=el.closest('[data-take]');return li?L.items.find(x=>x.id===+li.dataset.take):null;};
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#recBox [data-rec]');if(!b||b.tagName==='INPUT'||b.tagName==='SELECT')return;
  const a=b.dataset.rec,t=byEl(b);
  if(a==='start')start();
  else if(a==='stop')stop(true);
  else if(a==='open'){P.open=!P.open;keep();paint();}
  else if(a==='play'&&t)play(t);
  else if(a==='more'&&t){PLAY.open=PLAY.open===t.id?0:t.id;PLAY.del=0;paint();}
  else if(a==='lineup'&&t)lineup(t);
  else if(a==='dl'&&t)download(t);
  else if(a==='del'&&t){
    if(PLAY.del!==t.id){PLAY.del=t.id;paint();return;}
    if(PLAY.id===t.id){IA12_TAKE.stop();PLAY.id=0;}
    api({do:'delete',id:t.id}).then(()=>{L.items=L.items.filter(x=>x!==t);BUF.delete(t.id);say('Take deleted.');paint();}).catch(()=>say('Couldn\u2019t delete it. Check your connection.',true));}
  else if(a==='retry'&&L.failed)upload(L.failed.job);
  else if(a==='dlfailed'&&L.failed){const j=L.failed.job,x=document.createElement('a');x.href=URL.createObjectURL(j.blob);x.download=`${j.song.title||'Take'} (left you, right band).${/mp4/.test(j.blob.type)?'m4a':'webm'}`;document.body.appendChild(x);x.click();x.remove();}
  else if(a==='dropfailed'){L.failed=null;paint();}
});
document.addEventListener('input',e=>{
  const el=e.target;if(!el.closest||!el.closest('#recBox')||!el.dataset.rec)return;const t=byEl(el);const a=el.dataset.rec;
  if(!t)return;
  if(a==='g'||a==='b'){t[a]=+el.value;if(PLAY.id===t.id)IA12_TAKE.levels(a==='g'?t.g:null,a==='b'?t.b:null);update(t);}
  else if(a==='nudge'){t.nudge=+el.value;const nv=el.parentNode.querySelector('.nv');if(nv)nv.textContent=(t.nudge>0?'+':'')+t.nudge+' ms';update(t);}
});
document.addEventListener('change',e=>{
  const el=e.target;if(!el.closest||!el.closest('#recBox')||!el.dataset.rec)return;const a=el.dataset.rec,t=byEl(el);
  if(a==='dev'){P.dev=el.value;keep();if(R.on)say('The new microphone is used from the next take.');}
  else if(a==='mon'){P.mon=el.checked;keep();if(R.nodes)R.nodes.mon.gain.setTargetAtTime(P.mon?1:0,E.AC().currentTime,0.02);
    if(P.mon)say('You\u2019ll hear yourself through the app. Use headphones, or it will howl.');}
  else if(a==='all'){P.all=el.checked;keep();L.song=null;loadList(E.curSong(),true);}
  else if(a==='nudge'&&t&&PLAY.id===t.id)play(t,IA12_TAKE.pos());
  else if(a==='seek'&&t)play(t,+el.value);
  else if(a==='share'&&t){t.shared=el.checked;update(t);say(t.shared?`Shared with ${L.teacher.join(' and ')}.`:'Not shared any more.');paint();}
});
window.addEventListener('beforeunload',e=>{if(R.on||L.saving){e.preventDefault();e.returnValue='';}});

return {
  html,paint,start,stop:()=>stop(true),
  get on(){return R.on;},
  get can(){return L.can;},
  /* the band stopped (Stop, another song, the end): the take ends with it and is kept */
  followStopped(){if(R.on)stop(true);},
  /* a different song opened: show its takes */
  songChanged(){if(!P.all)loadList(E.curSong());}
};
};
