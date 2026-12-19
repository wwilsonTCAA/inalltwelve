/* In All Twelve recorder: voice notes with four tracks (docs/RECORDER-PLAN.md).
   Record a take, then record up to three more while hearing the first; bring in voice memos and other audio files;
   set each track's level and pan, mute or solo it; download the mix or each track.
   Everything stays on the device (Will, Dec 19): no account needed and nothing is uploaded. Tapes and their audio
   are kept in the browser's IndexedDB (database iat-recorder: store "tapes" for each tape's settings, store "audio"
   for each track's file). We ask the browser to keep that storage for good (navigator.storage.persist()); on iPhone
   the recordings are only safe from Safari's clean-up once the site is added to the Home Screen, so we say so.

   Timing: every recorded file has two channels. Left is the microphone. Right is silent except for one short
   marker the app writes at the exact moment the other tracks start playing (tape time `from`). Finding the
   marker in the file tells us, to the sample, where that moment is; adding the trip out to your ears and back
   in through the mic (`lag`, the browser's own estimate) lines the new track up with what you heard.
   Each track keeps `start`: the second of its own file that sits at tape time 0 (negative if it begins later).
   "Line up" (nudge, ms) moves a track later (+) or earlier (-) by hand. */
(function(){
'use strict';
const root=document.getElementById('rc');if(!root)return;
const CAN=true;   // anyone can record; nothing leaves the device
const KEY='iat-recorder-v1';
const NTR=4,MAX_SECS=30*60;
let P={tape:0,dev:'',mon:false,click:false,bpm:90,countIn:true,list:false,pos:{}};
try{Object.assign(P,JSON.parse(localStorage.getItem(KEY)||'{}')||{});}catch(e){}
if(!P.pos||typeof P.pos!=='object')P.pos={};
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(P));}catch(e){}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mmss=(s,tenths)=>{const neg=s<0;s=Math.abs(s);const m=Math.floor(s/60),x=s-m*60;return (neg?'-':'')+m+':'+(tenths?x.toFixed(1).padStart(4,'0'):String(Math.floor(x)).padStart(2,'0'));};
const when=ms=>{try{return new Date(ms).toLocaleString([], {month:'short',day:'numeric',year:new Date(ms).getFullYear()===new Date().getFullYear()?undefined:'numeric',hour:'numeric',minute:'2-digit'});}catch(e){return '';}};

let LIST={items:[],used:0,room:0,loaded:false};
let T=null;                       // the open tape
const BUF=new Map();              // take id (or 'p…' while saving) -> {buf: mono AudioBuffer, peaks}
let arm=0;                        // the track the next take goes on
let devices=[];
const PL={on:false,T0:0,from:0,nodes:[],timer:null,end:0};
const R={on:false,starting:false};
let msgTimer=null;

function ac(){return IA12_TAKE.ctx();}
function say(t,err){const el=document.getElementById('rcMsg');if(el){el.textContent=t||'';el.classList.toggle('err',!!err);}clearTimeout(msgTimer);if(t&&!err)msgTimer=setTimeout(()=>{if(el&&el.textContent===t)el.textContent='';},7000);}
/* ---------- storage on this device (IndexedDB) ---------- */
let DBP=null;
function db(){if(!DBP)DBP=new Promise((res,rej)=>{const r=indexedDB.open('iat-recorder',2);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains('tapes'))d.createObjectStore('tapes',{keyPath:'id',autoIncrement:true});if(!d.objectStoreNames.contains('audio'))d.createObjectStore('audio');
    if(!d.objectStoreNames.contains('meta'))d.createObjectStore('meta');};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});return DBP;}
async function idb(store,mode,fn){const d=await db();return new Promise((res,rej)=>{const tx=d.transaction(store,mode);const st=tx.objectStore(store);let out;
  const q=fn(st);if(q)q.onsuccess=()=>{out=q.result;};tx.oncomplete=()=>res(out);tx.onerror=tx.onabort=()=>rej(tx.error||new Error('storage'));});}
const tapeGet=id=>idb('tapes','readonly',st=>st.get(id));
const tapeAll=()=>idb('tapes','readonly',st=>st.getAll());
const tapePut=t=>idb('tapes','readwrite',st=>st.put(t));
const tapeDel=id=>idb('tapes','readwrite',st=>st.delete(id));
const audioGet=k=>idb('audio','readonly',st=>st.get(k));
const audioPut=(k,v)=>idb('audio','readwrite',st=>st.put(v,k));
async function delTake(k){if(!k)return;try{await idb('audio','readwrite',st=>st.delete(k));}catch(e){}}
const metaGet=k=>idb('meta','readonly',st=>st.get(k));
const metaPut=(k,v)=>idb('meta','readwrite',st=>st.put(v,k));
const blank=()=>({take:'',name:'',vol:1,pan:0,mute:false,solo:false,start:0,kind:'rec',nudge:0,secs:0,fx:{space:0,tape:0,tone:0}});
function summary(t){let secs=0;for(const x of t.tracks)if(x.take)secs=Math.max(secs,(x.secs||0)-x.start+x.nudge/1000);return {id:t.id,title:t.title,secs,tracks:t.tracks.filter(x=>x.take).length,updated:t.updated};}
let persisted=null;
async function keepSafe(){if(persisted!==null)return;persisted=false;try{if(navigator.storage&&navigator.storage.persist)persisted=await navigator.storage.persist();}catch(e){}}
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const INSTALLED=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;

/* ---------- where recordings are kept (Will, Dec 19) ----------
   The first time, people choose. "In a folder on this computer" (Chrome and Edge on a computer, File System Access API):
   every tape is also written as real files into a folder they pick, one subfolder per tape with tape.json (its settings)
   and each track's audio file, so clearing the browser can't lose them, and "Restore" brings them back from the folder.
   The folder is remembered (its handle is kept in IndexedDB); the browser may ask again for permission on a later visit,
   which takes one tap (Reconnect). "In this browser": IndexedDB only, with Save to Files on each tape.
   P.store: '' (not chosen yet), 'folder' or 'browser'. */
const CAN_FOLDER=typeof window.showDirectoryPicker==='function';
const FD={h:null,ok:false,q:Promise.resolve(),err:''};
const safeName=s=>String(s||'').replace(/[\\/:*?"<>|\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim().slice(0,60)||'Tape';
const extOf=type=>/mp4|m4a|aac/.test(type)?'m4a':/mpeg|mp3/.test(type)?'mp3':/wav/.test(type)?'wav':/flac/.test(type)?'flac':/ogg/.test(type)?'ogg':'webm';
async function folderInit(){
  if(!CAN_FOLDER)return;try{FD.h=await metaGet('dir');}catch(e){FD.h=null;}
  if(FD.h){try{FD.ok=(await FD.h.queryPermission({mode:'readwrite'}))==='granted';}catch(e){FD.ok=false;}}
}
async function folderPick(){
  let h;try{h=await window.showDirectoryPicker({id:'iat-recorder',mode:'readwrite',startIn:'music'});}catch(e){if(e&&e.name!=='AbortError')say('Couldn\u2019t open that folder.',true);return;}
  FD.h=h;FD.ok=true;try{await metaPut('dir',h);}catch(e){}
  P.store='folder';keep();say(`Recordings are saved in \u201c${h.name}\u201d now.`);
  await syncAll();await loadList();render();
}
async function folderReconnect(){
  if(!FD.h)return folderPick();
  try{FD.ok=(await FD.h.requestPermission({mode:'readwrite'}))==='granted';}catch(e){FD.ok=false;}
  if(FD.ok){say(`Reconnected to \u201c${FD.h.name}\u201d.`);await syncAll();await loadList();}
  render();
}
function useBrowser(){P.store='browser';keep();keepSafe();render();}
/* one tape -> its subfolder: tape.json + one file per track; files no longer on the tape are removed */
function writeTape(rec){
  if(P.store!=='folder'||!FD.ok||!FD.h||!rec||!rec.dir)return Promise.resolve();
  FD.q=FD.q.then(async()=>{
    try{
      const d=await FD.h.getDirectoryHandle(rec.dir,{create:true});const want=new Set(['tape.json']);
      for(const t of rec.tracks){if(!t.take)continue;const a=await audioGet(t.take);if(!a)continue;const fn=t.take+'.'+extOf(a.type);want.add(fn);
        let exists=true;try{await d.getFileHandle(fn);}catch(e){exists=false;}
        if(!exists){const fh=await d.getFileHandle(fn,{create:true});const w=await fh.createWritable();await w.write(a.blob);await w.close();}}
      const meta=Object.assign({app:'In All Twelve recorder',version:1},rec,{files:Object.fromEntries(await Promise.all(rec.tracks.filter(t=>t.take).map(async t=>{const a=await audioGet(t.take);return [t.take,a?{file:t.take+'.'+extOf(a.type),type:a.type,secs:a.secs}:null];})))});
      delete meta.id;
      const jh=await d.getFileHandle('tape.json',{create:true});const w=await jh.createWritable();await w.write(JSON.stringify(meta,null,1));await w.close();
      for await(const [name,h] of d.entries())if(h.kind==='file'&&!want.has(name))try{await d.removeEntry(name);}catch(e){}
      FD.err='';
    }catch(e){if(e&&(e.name==='NotAllowedError'||e.name==='SecurityError'))FD.ok=false;FD.err='Couldn\u2019t save to your folder.';
      const b=document.getElementById('rcFolderBar');if(b)render();}
  });
  return FD.q;
}
function removeTapeDir(dir){if(P.store!=='folder'||!FD.ok||!FD.h||!dir)return;FD.q=FD.q.then(()=>FD.h.removeEntry(dir,{recursive:true}).catch(()=>{}));}
async function syncAll(){if(P.store!=='folder'||!FD.ok)return;let all=[];try{all=await tapeAll();}catch(e){}for(const t of all){if(!t.dir){fillIds(t);await tapePut(t);}await writeTape(t);}}
function fillIds(t){if(!t.uid)t.uid=Math.random().toString(36).slice(2,10);if(!t.dir){const d=new Date(t.created||Date.now());t.dir=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${safeName(t.title)} (${t.uid.slice(0,4)})`;}}
/* tapes in the folder that this browser doesn't have (after clearing site data, or on another browser on this computer) */
async function folderOnly(){
  if(P.store!=='folder'||!FD.ok||!FD.h)return [];
  const have=new Set();try{(await tapeAll()).forEach(t=>t.uid&&have.add(t.uid));}catch(e){}
  const out=[];
  try{for await(const [name,h] of FD.h.entries()){if(h.kind!=='directory')continue;
    try{const f=await (await h.getFileHandle('tape.json')).getFile();const j=JSON.parse(await f.text());if(j&&j.uid&&!have.has(j.uid)&&Array.isArray(j.tracks))out.push({dir:name,title:j.title||name,updated:j.updated||f.lastModified,n:j.tracks.filter(t=>t.take).length});}catch(e){}}}catch(e){}
  return out.sort((a,b)=>b.updated-a.updated);
}
async function restore(dir){
  try{const d=await FD.h.getDirectoryHandle(dir);const j=JSON.parse(await (await (await d.getFileHandle('tape.json')).getFile()).text());
    const files=j.files||{};
    for(const t of j.tracks){if(!t.take)continue;const fi=files[t.take];if(!fi){t.take='';continue;}
      try{const f=await (await d.getFileHandle(fi.file)).getFile();await audioPut(t.take,{blob:f,type:fi.type||f.type,secs:fi.secs||t.secs,tape:0,at:Date.now()});}catch(e){t.take='';}}
    const rec={uid:j.uid,dir,title:j.title||dir,bpm:j.bpm||90,created:j.created||Date.now(),updated:j.updated||Date.now(),tracks:j.tracks};
    rec.id=await tapePut(rec);say(`Restored \u201c${rec.title}\u201d.`);await loadList();render();}
  catch(e){say('Couldn\u2019t restore that tape from the folder.',true);}
}
/* Save to Files: the phone's share sheet where it can take files (iPhone: Save to Files), otherwise downloads */
async function saveToFiles(){
  const files=[];
  for(const [i,t] of T.tracks.entries()){if(!t.take)continue;const a=await audioGet(t.take);if(!a)continue;
    files.push(new File([a.blob],`${safeName(T.title)} - ${safeName(t.name||'Track '+(i+1))}.${extOf(a.type)}`,{type:a.type}));}
  if(!files.length)return;
  if(navigator.canShare&&navigator.share){try{if(navigator.canShare({files})){await navigator.share({files,title:T.title});return;}}catch(e){if(e&&e.name==='AbortError')return;}}
  for(const f of files){const x=document.createElement('a');x.href=URL.createObjectURL(f);x.download=f.name;document.body.appendChild(x);x.click();x.remove();await new Promise(r=>setTimeout(r,400));}
  say(`Downloaded ${files.length} track${files.length===1?'':'s'}.`);
}
function storeHtml(){
  if(!P.store)return `<div class="rc-choose" id="rcFolderBar"><h2>Where should your recordings be kept?</h2>
    <div class="rc-opts2">
      ${CAN_FOLDER?`<div class="rc-opt"><h3>In a folder on this computer</h3><p>Like Voice Memos: every recording is saved as a real audio file in a folder you pick, so clearing the browser can\u2019t delete it. Recommended.</p><button type="button" class="rc-btn main" data-a="folder">Pick a folder</button></div>`:''}
      <div class="rc-opt"><h3>In this browser</h3><p>Nothing to set up. But clearing this site\u2019s data deletes the recordings, so use <b>Save to Files</b> on anything you want to keep.${IOS&&!INSTALLED?' On iPhone, add this page to your Home Screen first (Share > Add to Home Screen): Safari clears sites you haven\u2019t opened for a week, but not Home Screen apps.':''}${!CAN_FOLDER&&!IOS?' (Saving to a folder needs Chrome or Edge on a computer.)':''}</p><button type="button" class="rc-btn${CAN_FOLDER?'':' main'}" data-a="browser">Keep them in the browser</button></div>
    </div></div>`;
  if(P.store==='folder'&&FD.h&&!FD.ok)return `<div class="rc-choose warn" id="rcFolderBar"><p><b>Reconnect your folder \u201c${esc(FD.h.name)}\u201d</b> so recordings are saved there too. Until then they\u2019re only in this browser.</p><button type="button" class="rc-btn main" data-a="reconnect">Reconnect</button></div>`;
  if(P.store==='folder'&&!FD.h)return `<div class="rc-choose warn" id="rcFolderBar"><p><b>Pick your recordings folder again</b> so recordings are saved there.</p><button type="button" class="rc-btn main" data-a="folder">Pick a folder</button></div>`;
  return '';
}
function whereHtml(){
  if(P.store==='folder'&&FD.h&&FD.ok)return `Saved in your folder \u201c${esc(FD.h.name)}\u201d, one subfolder per tape, and in this browser. Nothing is uploaded.${FD.err?` <b>${esc(FD.err)}</b>`:''} <button type="button" class="rc-lnk" data-a="where">Change</button>`;
  if(P.store==='browser')return `Kept in this browser only: nothing is uploaded, and clearing this site\u2019s data deletes them, so use Save to Files on anything you want to keep.${IOS&&!INSTALLED?' <b>On iPhone, add this page to your Home Screen</b> and record from there.':''} <button type="button" class="rc-lnk" data-a="where">Change</button>`;
  return 'Nothing is uploaded and no account is needed.';
}

/* ---------- tape length and timing ---------- */
const trk=i=>T.tracks[i];
const bufOf=t=>{const b=BUF.get(t.take||t.pend);return b&&b.buf;};
function tapeLen(){let L=0;for(const t of T.tracks){const b=bufOf(t);const d=b?b.duration:(t.take?t.secs||0:0);if(d)L=Math.max(L,d-t.start+t.nudge/1000);}return Math.max(0,L);}
const audible=t=>{const solo=T.tracks.some(x=>x.solo&&(x.take||x.pend));return (t.take||t.pend)&&(solo?t.solo:!t.mute);};
/* ---------- effects: three sliders per track (docs/RECORDER-PLAN.md, "Effects") ----------
   Each one sounds good at the low end and goes somewhere strange at the top (Will, Dec 19).
   Space  0..1   dry > room > big hall > a washed-out, echoing cloud (the dry sound sinks into it)
   Tape   0..1   clean > warm and glued (soft saturation, gentle squeeze) > driven, dark, wobbling, blown out
   Tone  -1..1   flat in the middle; left darker, then an old radio; right brighter, then thin and airy
   The same chain runs while playing and in Download the mix (OfflineAudioContext). */
const FX0={space:0,tape:0,tone:0};
const fxOf=t=>Object.assign({},FX0,t.fx||{});
const lerp=(a,b,x)=>a+(b-a)*Math.max(0,Math.min(1,x));
function makeIRbuf(c,sec){const sr=c.sampleRate,n=Math.floor(sr*sec),b=c.createBuffer(2,n,sr);
  for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){lp=lp*0.6+(Math.random()*2-1)*0.4;d[i]=lp*Math.pow(1-i/n,3.2)*(i<sr*0.01?i/(sr*0.01):1);}}return b;}
/* one shared reverb and echo per output, fed by every track's Space send */
const VERBS=new WeakMap();
function verbFor(c,dest){
  let m=VERBS.get(c);if(!m){m=new Map();VERBS.set(c,m);}
  if(m.has(dest))return m.get(dest);
  const rev=c.createConvolver();rev.buffer=makeIRbuf(c,3.6);const ret=c.createGain();ret.gain.value=0.8;
  const pre=c.createBiquadFilter();pre.type='lowpass';pre.frequency.value=7000;
  const inp=c.createGain();inp.connect(pre).connect(rev).connect(ret).connect(dest);
  // the far end: a dark echo that keeps repeating into the reverb
  const ech=c.createGain(),dl=c.createDelay(2),fb=c.createGain(),dlp=c.createBiquadFilter();dl.delayTime.value=0.42;fb.gain.value=0.58;dlp.type='lowpass';dlp.frequency.value=2600;
  ech.connect(dl);dl.connect(dlp).connect(fb).connect(dl);dlp.connect(rev);dlp.connect(ret);
  const v={inp,ech};m.set(dest,v);return v;
}
function curve(k){const n=1024,cv=new Float32Array(n),norm=Math.tanh(k);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;cv[i]=Math.tanh(k*x)/norm;}return cv;}
function applyFx(n,t,c,at){
  const f=fxOf(t),a=f.tape,v=f.tone,sp=f.space,set=(p,val)=>{if(at==null)p.value=val;else p.setTargetAtTime(val,at,0.04);};
  // Tape
  const k=0.05+a*a*24;if(Math.abs((n.k||0)-k)>0.05){n.sh.curve=curve(k);n.k=k;}
  set(n.drive.gain,1+a*5);set(n.make.gain,(1+a*0.5)/(1+a*4));
  set(n.cmp.threshold,-6-a*24);set(n.cmp.ratio,1+a*9);
  set(n.tlp.frequency,a<0.5?lerp(20000,11000,a/0.5):lerp(11000,2200,(a-0.5)/0.5));
  set(n.wowD.gain,a>0.45?lerp(0,32,(a-0.45)/0.55):0);set(n.flD.gain,a>0.6?lerp(0,9,(a-0.6)/0.4):0);
  // Tone
  set(n.lo.gain,lerp(0,7,-v)-lerp(0,7,v));set(n.hi.gain,lerp(0,9,v)-lerp(0,12,-v));
  set(n.hp.frequency,v<-0.6?lerp(20,420,(-v-0.6)/0.4):v>0.6?lerp(20,650,(v-0.6)/0.4):20);
  set(n.lp.frequency,v<-0.6?lerp(20000,2600,(-v-0.6)/0.4):20000);
  // Space
  set(n.send.gain,sp<0.6?sp*0.75:lerp(0.45,1.1,(sp-0.6)/0.4));set(n.esend.gain,sp>0.55?lerp(0,0.75,(sp-0.55)/0.45):0);
  set(n.dry.gain,sp>0.8?lerp(1,0.45,(sp-0.8)/0.2):1);
}
function sched(c,dest,t,T0,from){
  const b=bufOf(t);if(!b)return null;
  const fp=t.start+from-t.nudge/1000;if(fp>=b.duration)return null;
  const s=c.createBufferSource();s.buffer=b;
  const n={s};
  // Tape: drive > soft clip > squeeze > darken; wow and flutter wobble the pitch
  n.drive=c.createGain();n.sh=c.createWaveShaper();n.sh.oversample='2x';n.cmp=c.createDynamicsCompressor();n.cmp.attack.value=0.006;n.cmp.release.value=0.2;n.cmp.knee.value=12;
  n.make=c.createGain();n.tlp=c.createBiquadFilter();n.tlp.type='lowpass';n.tlp.Q.value=0.6;
  // Tone: a tilt, plus band limits at the ends
  n.lo=c.createBiquadFilter();n.lo.type='lowshelf';n.lo.frequency.value=280;n.hi=c.createBiquadFilter();n.hi.type='highshelf';n.hi.frequency.value=3200;
  n.hp=c.createBiquadFilter();n.hp.type='highpass';n.hp.Q.value=0.7;n.lp=c.createBiquadFilter();n.lp.type='lowpass';n.lp.Q.value=0.9;
  n.g=c.createGain();n.g.gain.value=t.vol;n.dry=c.createGain();n.send=c.createGain();n.esend=c.createGain();
  s.connect(n.drive).connect(n.sh).connect(n.cmp).connect(n.make).connect(n.tlp).connect(n.lo).connect(n.hi).connect(n.hp).connect(n.lp).connect(n.g);
  let out=n.g;if(c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=t.pan;n.g.connect(p);out=p;}
  n.out=out;out.connect(n.dry).connect(dest);
  const vb=verbFor(c,dest);out.connect(n.send).connect(vb.inp);out.connect(n.esend).connect(vb.ech);
  const wow=c.createOscillator(),fl=c.createOscillator();wow.frequency.value=0.55;fl.frequency.value=6.3;n.wowD=c.createGain();n.flD=c.createGain();
  wow.connect(n.wowD).connect(s.detune);fl.connect(n.flD).connect(s.detune);
  applyFx(n,t,c,null);
  const at=fp>=0?T0:T0-fp;wow.start(at);fl.start(at);
  if(fp>=0)s.start(T0,fp);else s.start(T0-fp,0);
  s.onended=()=>{try{wow.stop();fl.stop();}catch(e){}};
  n.lfo=[wow,fl];
  return n;
}

/* ---------- decoding: a track as one mono buffer, plus its outline ---------- */
function mono(buf,kind){
  const c=ac(),n=buf.length,m=c.createBuffer(1,n,buf.sampleRate),d=m.getChannelData(0);
  if(kind==='rec'||buf.numberOfChannels===1)d.set(buf.getChannelData(0));
  else{const k=1/buf.numberOfChannels;for(let ch=0;ch<buf.numberOfChannels;ch++){const x=buf.getChannelData(ch);for(let i=0;i<n;i++)d[i]+=x[i]*k;}}
  return m;
}
function peaksOf(b){const d=b.getChannelData(0),N=Math.max(1,Math.floor(b.duration*200)),step=d.length/N,p=new Float32Array(N);
  for(let i=0;i<N;i++){let mx=0;const a=Math.floor(i*step),z=Math.min(d.length,Math.floor((i+1)*step));for(let j=a;j<z;j+=4){const v=Math.abs(d[j]);if(v>mx)mx=v;}p[i]=mx;}return p;}
function keepBuf(id,buf,kind){const m=mono(buf,kind);BUF.set(id,{buf:m,peaks:peaksOf(m)});}
async function loadTrack(t){
  if(!t.take||BUF.has(t.take))return;
  try{const a=await audioGet(t.take);if(!a)throw new Error('gone');const b=await IA12_TAKE.fromBlob(a.blob);keepBuf(t.take,b,t.kind);}
  catch(e){say('One of the tracks couldn\u2019t be read from this device.',true);}
}

/* ---------- screens ---------- */
function render(){
  root.classList.toggle('skin-tape',P.skin==='tape');
  if(!T||P.list){renderList();return;}
  renderTape();
}
async function loadList(){
  try{const all=await tapeAll();LIST.items=all.map(summary).sort((a,b)=>b.updated-a.updated);}catch(e){LIST.items=[];say('This browser won\u2019t let the recorder keep files (private browsing?).',true);}
  try{const e=await navigator.storage.estimate();LIST.used=e.usage||0;LIST.room=e.quota||0;}catch(e){}
  LIST.restore=await folderOnly();
  LIST.loaded=true;
}
/* Look: the clean default, or "Cassette", an original take on an 80s/90s cassette four-track (Will, Dec 19). Kept in P.skin. */
function skinHtml(){const t=P.skin==='tape';return `<div class="rc-skin" role="group" aria-label="Look"><button type="button" data-a="skin" data-v="" aria-pressed="${!t}">Clean</button><button type="button" data-a="skin" data-v="tape" aria-pressed="${t}">Cassette</button></div>`;}
const REEL='<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="20" cy="20" r="6" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M20 3v9M34.7 28.5l-7.8-4.5M5.3 28.5l7.8-4.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
function cassHtml(){return `<div class="rc-cass" aria-hidden="true"><div class="lbl"><b>${esc(T.title||'Untitled tape')}</b><i>A</i></div><div class="win"><span class="pk l"></span><span class="pk r"></span><span class="reel l">${REEL}</span><span class="reel r">${REEL}</span></div><div class="eng">Four-track cassette \u00b7 ${P.bpm} bpm</div></div>`;}
function renderList(){
  const it=LIST.items;
  root.innerHTML=`
    <div class="rc-top"><h1 style="flex:1">Recorder</h1>${skinHtml()}${CAN?`<button type="button" class="rc-btn main" data-a="new">\u25cf New recording</button>`:''}</div>
    ${storeHtml()}
    ${CAN?`<div class="rc-drop" id="rcDrop">Bring in a voice memo or any audio file: <button type="button" class="rc-lnk" data-a="pick">choose a file</button> or drop it here.
      <span class="rc-note" style="display:block;margin-top:6px">On iPhone: in Voice Memos, tap \u2026 > Save to Files, then choose it here. On a Mac, drag a memo straight out of Voice Memos.</span></div>`:''}
    <span class="rc-msg" id="rcMsg" role="status"></span>
    ${!LIST.loaded?'<p class="muted">Loading your tapes\u2026</p>':it.length?`<ul class="rc-list">${it.map(t=>`<li><button type="button" data-open="${t.id}"><b>${esc(t.title)}</b><span class="n">${mmss(t.secs)}</span><span class="sub">${esc(when(t.updated))} \u00b7 ${t.tracks} track${t.tracks===1?'':'s'}</span></button></li>`).join('')}</ul>`:`<p class="muted">No tapes yet. Press New recording, play something, and it\u2019s kept here.</p>`}
    ${LIST.restore&&LIST.restore.length?`<h2 style="margin:8px 0 0;font-size:18px">In your folder, not in this browser</h2><ul class="rc-list">${LIST.restore.map(t=>`<li><button type="button" data-restore="${esc(t.dir)}"><b>${esc(t.title)}</b><span class="n">Restore</span><span class="sub">${esc(when(t.updated))} \u00b7 ${t.n} track${t.n===1?'':'s'}</span></button></li>`).join('')}</ul>`:''}
    <p class="rc-note">${whereHtml()}${LIST.used>1048576?` (${(LIST.used/1048576).toFixed(LIST.used<10485760?1:0)} MB used in the browser)`:''}</p>
    <input type="file" id="rcFile" accept="audio/*,.m4a,.mp3,.wav,.aac,.caf,.flac,.ogg,.webm" hidden>`;
}
function trackHtml(t,i){
  const has=!!(t.take||t.pend),ro=!T.mine,armed=CAN&&!ro&&arm===i;
  return `<div class="rc-trk${armed?' armed':''}" data-tr="${i}">
    <div class="rc-head">
      <div class="row">
        <input class="rc-name" data-f="name" value="${esc(t.name||'Track '+(i+1))}" aria-label="Track ${i+1} name"${ro?' readonly':''}>
        ${ro?'':`<button type="button" class="rc-tg arm" data-a="arm" aria-pressed="${armed}" title="Record on this track next" aria-label="Record on track ${i+1}">\u25cf</button>`}
        <button type="button" class="rc-tg" data-a="mute" aria-pressed="${!!t.mute}" title="Mute">M</button>
        <button type="button" class="rc-tg" data-a="solo" aria-pressed="${!!t.solo}" title="Solo">S</button>
      </div>
      <label class="sl">Level <input type="range" data-f="vol" min="0" max="1.5" step="0.05" value="${t.vol}"></label>
      <label class="sl">Pan <input type="range" data-f="pan" min="-1" max="1" step="0.05" value="${t.pan}"></label>
      ${has?`<div class="rc-fx" role="group" aria-label="Effects">${(f=>`<label title="Dry, then a room, then a hall, then a washed-out echoing cloud">Space<input type="range" data-fx="space" min="0" max="1" step="0.01" value="${f.space}"></label><label title="Clean, then warm and glued, then driven, dark and wobbling">Tape<input type="range" data-fx="tape" min="0" max="1" step="0.01" value="${f.tape}"></label><label title="Middle is flat. Left: darker, then an old radio. Right: brighter, then thin and airy">Tone<input type="range" data-fx="tone" min="-1" max="1" step="0.01" value="${f.tone}"></label>`)(fxOf(t))}${(t.fx&&(t.fx.space||t.fx.tape||t.fx.tone))?'<button type="button" class="rc-lnk" data-a="fxreset">Reset effects</button>':''}</div>`:''}
      ${has?`<label class="rc-nudge" title="Move this track later (+) or earlier (\u2212) if it sounds off">Line up <input type="range" data-f="nudge" min="-300" max="300" step="5" value="${t.nudge}"><span class="nv">${t.nudge>0?'+':''}${t.nudge} ms</span></label>`:''}
      ${ro?'':`<div class="more">${has?`<button type="button" class="rc-lnk" data-a="clear">${T._clear===i?'Press again to clear':'Clear track'}</button>`:''}<button type="button" class="rc-lnk" data-a="import">Bring in a file</button></div>`}
    </div>
    <div class="rc-lane" data-lane="${i}">${has?`<canvas></canvas>`:`<div class="empty">${t.saving!=null?`Saving\u2026 ${t.saving}%`:ro?'Empty':armed?'Press \u25cf to record here, or drop a file':'Empty'}</div>`}<i class="rc-ph"></i></div>
  </div>`;
}
function renderTape(){
  const ro=!T.mine;
  root.innerHTML=`
    <div class="rc-top">
      <button type="button" class="rc-btn" data-a="list" aria-label="Your tapes">\u2190 Your tapes</button>
      <input class="rc-title" id="rcTitle" value="${esc(T.title)}" aria-label="Tape name"${ro?' readonly':''}>
      ${ro?'<span class="rc-note">Shared with you. Changes to the mix aren\u2019t saved.</span>':''}
      ${skinHtml()}
    </div>
    ${P.store==='folder'?storeHtml():''}
    <div class="rc-deck${PL.on||R.on?' rolling':''}${R.on?' recording':''}">
      ${cassHtml()}
      <div class="rc-trans">
        <button type="button" class="rc-round" data-a="home" aria-label="Back to the start" title="Back to the start"><svg viewBox="0 0 20 20"><path d="M5 4v12M16 4 7 10l9 6z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg></button>
        ${CAN&&!ro?`<button type="button" class="rc-round rec${R.on?' on':''}" data-a="rec" aria-label="${R.on?'Stop recording':'Record on '+esc(trk(arm).name||'track '+(arm+1))}" title="Record (R)"${R.starting?' disabled':''}><i></i></button>`:''}
        <button type="button" class="rc-round" data-a="play" aria-label="${PL.on||R.on?'Stop':'Play'}" title="Play or stop (space)">${PL.on||R.on?'<svg viewBox="0 0 20 20"><rect x="5" y="5" width="10" height="10" rx="1.5" fill="currentColor"/></svg>':'<svg viewBox="0 0 20 20"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>'}</button>
        <span class="rc-time${R.on?' live':''}" id="rcTime">${mmss(curPos(),true)}<small>/ ${mmss(tapeLen())}</small></span>
        ${R.on?'<span class="rc-meter" id="rcMeter"><b></b></span>':''}
      </div>
      <div class="rc-opts">
        <label><input type="checkbox" data-o="click"${P.click?' checked':''}> Click</label>
        <label>BPM <input type="number" data-o="bpm" min="40" max="260" value="${P.bpm}"></label>
        <label><input type="checkbox" data-o="countIn"${P.countIn?' checked':''}${P.click?'':' disabled'}> Count in a bar</label>
        ${CAN&&!ro?`<label>Mic <select data-o="dev" aria-label="Microphone"><option value="">Default microphone</option>${devices.map(d=>`<option value="${esc(d.deviceId)}"${d.deviceId===P.dev?' selected':''}>${esc(d.label||'Microphone')}</option>`).join('')}</select></label>
        <label><input type="checkbox" data-o="mon"${P.mon?' checked':''}> Hear myself</label>`:''}
      </div>
      <span class="rc-msg" id="rcMsg" role="status"></span>
    </div>
    <div class="rc-tracks" id="rcTracks">${T.tracks.map(trackHtml).join('')}</div>
    <div class="rc-bottom">
      <button type="button" class="rc-btn" data-a="dl"${tapeLen()>0?'':' disabled'}>Download the mix</button>
      <button type="button" class="rc-btn" data-a="dltracks"${T.tracks.some(t=>t.take)?'':' disabled'}>Save to Files</button>
      ${ro?'':`<button type="button" class="rc-btn danger" data-a="deltape" style="margin-left:auto">${T._del?'Press again to delete this tape':'Delete tape'}</button>`}
    </div>
    ${ro?'':`<p class="rc-note">Wear headphones when you record over other tracks, so the mic hears only you. On a Mac your iPhone can be the mic (\u201ciPhone Microphone\u201d). Space plays and stops; R records.</p>`}
    <input type="file" id="rcFile" accept="audio/*,.m4a,.mp3,.wav,.aac,.caf,.flac,.ogg,.webm" hidden>`;
  drawAll();
}
function drawAll(){T&&T.tracks.forEach((t,i)=>draw(i));movePh();}
function draw(i){
  const lane=root.querySelector(`[data-lane="${i}"]`);if(!lane)return;const cv=lane.querySelector('canvas');if(!cv)return;
  const t=trk(i),b=BUF.get(t.take||t.pend);const W=lane.clientWidth,H=lane.clientHeight,dpr=window.devicePixelRatio||1;
  cv.width=W*dpr;cv.height=H*dpr;const g=cv.getContext('2d');g.scale(dpr,dpr);g.clearRect(0,0,W,H);
  if(!b){g.fillStyle=getComputedStyle(lane).color;g.font='13px sans-serif';g.fillText(t.saving!=null?`Saving\u2026 ${t.saving}%`:'Loading\u2026',10,H/2+4);return;}
  const L=Math.max(scaleLen(),1),col=getComputedStyle(lane.parentNode).getPropertyValue('--tc').trim()||'#2E3092';
  g.fillStyle=col;g.globalAlpha=t.mute||(!audible(t)&&T.tracks.some(x=>x.solo))?0.3:0.85;
  const p=b.peaks,mid=H/2;
  for(let x=0;x<W;x++){const tt=x/W*L;const fp=t.start+tt-t.nudge/1000;const k=Math.floor(fp*200);if(k<0||k>=p.length)continue;const h=Math.max(1,Math.min(1,p[k]*1.4)*(H/2-4));g.fillRect(x,mid-h,1,h*2);}
}
function scaleLen(){return Math.max(tapeLen()*1.05,R.on?Math.max(20,curPos()+10):20);}
function movePh(){const L=scaleLen(),p=Math.max(0,curPos());root.style.setProperty('--wind',Math.min(1,p/Math.max(L,1)).toFixed(3));root.querySelectorAll('.rc-ph').forEach(ph=>{const w=ph.parentNode.clientWidth;ph.style.transform=`translateX(${Math.min(w-2,p/L*w)}px)`;});
  const tm=document.getElementById('rcTime');if(tm)tm.innerHTML=`${mmss(curPos(),true)}<small>/ ${mmss(Math.max(tapeLen(),R.on?curPos():0))}</small>`;}
function curPos(){if(PL.on||R.on)return PL.from+(ac().currentTime-PL.T0);return T?+(P.pos[T.id]||0):0;}
function setPos(s){if(!T)return;P.pos[T.id]=Math.max(0,+s.toFixed(2));keep();}

/* ---------- opening and saving tapes ---------- */
async function openTape(id){
  stopAll();
  let t=null;try{t=await tapeGet(id);}catch(e){}
  if(!t){T=null;P.tape=0;P.list=true;keep();await loadList();render();say('That tape isn\u2019t on this device any more.',true);return;}
  T=t;T.mine=true;while(T.tracks.length<NTR)T.tracks.push(blank());T.tracks.forEach(x=>{x.pend=null;});
  P.tape=T.id;P.list=false;keep();
  arm=T.tracks.findIndex(x=>!x.take);if(arm<0)arm=0;
  render();
  await Promise.all(T.tracks.map(loadTrack));
  if(T)renderTape();
}
async function newTape(file){
  try{const t={title:file?file.name.replace(/\.[^.]+$/,'').slice(0,120):'New tape '+new Date().toLocaleDateString([], {month:'short',day:'numeric'}),bpm:P.bpm,
      tracks:Array.from({length:NTR},blank),created:Date.now(),updated:Date.now()};
    fillIds(t);t.id=await tapePut(t);writeTape(t);T=t;T.mine=true;T.tracks.forEach(x=>x.pend=null);arm=0;P.tape=T.id;P.list=false;keep();LIST.items.unshift(summary(T));renderTape();
    keepSafe();
    if(file)importFile(file,0);}
  catch(e){say('This browser won\u2019t let the recorder keep files (private browsing?).',true);}
}
let saveTimer=null;
function save(){if(!T||!T.mine)return;clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,500);}
async function saveNow(){if(!T||!T.mine)return;clearTimeout(saveTimer);const id=T.id;
  fillIds(T);
  const rec={id,uid:T.uid,dir:T.dir,title:(T.title||'').slice(0,120)||'Untitled tape',bpm:P.bpm,created:T.created||Date.now(),updated:Date.now(),
    tracks:T.tracks.map(t=>({take:t.take||'',name:(t.name||'').slice(0,40),vol:t.vol,pan:t.pan,mute:!!t.mute,solo:!!t.solo,start:t.start,kind:t.kind,nudge:t.nudge,secs:t.secs||0,fx:fxOf(t)}))};
  try{await tapePut(rec);T.updated=rec.updated;writeTape(rec);
    const li=LIST.items.find(x=>x.id===id),sm=summary(rec);if(li)Object.assign(li,sm);else LIST.items.unshift(sm);}
  catch(e){say('Couldn\u2019t save on this device. It may be out of space.',true);}}

/* ---------- playing ---------- */
const master=()=>{const c=ac();if(!PL.master){PL.master=c.createGain();PL.master.connect(c.destination);}return PL.master;};
function startPlayback(from,T0){
  const c=ac();PL.from=from;PL.T0=T0;PL.nodes=[];
  T.tracks.forEach((t,i)=>{if(R.on&&i===R.track)return;if(!audible(t))return;const n=sched(c,master(),t,T0,from);if(n)PL.nodes[i]=n;});
}
function play(){
  if(!T)return;if(PL.on||R.on){stopAll();return;}
  if(!tapeLen()){say('Nothing to play yet. Press \u25cf to record.');return;}
  let from=curPos();if(from>=tapeLen()-0.05)from=0;
  const c=ac();startPlayback(from,c.currentTime+0.06);PL.on=true;PL.end=tapeLen();
  clicks(true);loop();renderTape();
}
function loop(){clearInterval(PL.timer);PL.timer=setInterval(()=>{
  if(!PL.on&&!R.on){clearInterval(PL.timer);return;}
  movePh();clicks();meter();
  if(PL.on&&!R.on&&curPos()>=PL.end+0.05){setPos(0);stopAll();}
  if(R.on&&curPos()>MAX_SECS){say('Recordings stop at 30 minutes. This one was kept.');recStop();}
},40);}
function stopAll(){
  if(R.on){recStop();return;}
  const was=PL.on;if(was)setPos(Math.max(0,curPos()));
  PL.on=false;clearInterval(PL.timer);PL.nodes.forEach(n=>{if(n)try{n.s.stop();}catch(e){}});PL.nodes=[];CL.next=null;
  if(was&&T)renderTape();
}
/* live level and pan changes while it plays */
function liveMix(){if(!PL.on&&!R.on)return;const t0=ac().currentTime;
  T.tracks.forEach((t,i)=>{const n=PL.nodes[i];if(n){n.g.gain.setTargetAtTime(audible(t)?t.vol:0,t0,0.03);if(n.out.pan)n.out.pan.setTargetAtTime(t.pan,t0,0.03);applyFx(n,t,ac(),t0);}});}
function restartAt(){if(PL.on&&!R.on){const p=curPos();PL.nodes.forEach(n=>{if(n)try{n.s.stop();}catch(e){}});startPlayback(p,ac().currentTime+0.04);}}

/* ---------- the click: beats at 0, 1, 2… on the tape at P.bpm; never recorded ---------- */
const CL={next:null};
function clicks(reset){
  if(!P.click||(!PL.on&&!R.on)){CL.next=null;return;}
  const c=ac(),spb=60/P.bpm;
  // during a count-in the tape position is still negative, so the first clicks are the count
  if(reset||CL.next==null){const pos=PL.from+(c.currentTime-PL.T0);CL.next=Math.ceil((pos-1e-4)/spb);}
  for(;;){const at=PL.T0+(CL.next*spb-PL.from);if(at>c.currentTime+0.15)break;
    if(at>=c.currentTime-0.01){const o=c.createOscillator(),g=c.createGain();const one=((CL.next%4)+4)%4===0;o.frequency.value=one?1500:1000;
      g.gain.setValueAtTime(0.0001,at);g.gain.exponentialRampToValueAtTime(one?0.3:0.18,at+0.002);g.gain.exponentialRampToValueAtTime(0.0001,at+0.05);o.connect(g).connect(c.destination);o.start(at);o.stop(at+0.07);}
    CL.next++;}
}

/* ---------- microphones ---------- */
async function listDevices(){try{const all=await navigator.mediaDevices.enumerateDevices();devices=all.filter(d=>d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default'&&d.deviceId!=='communications');}catch(e){devices=[];}}
if(navigator.mediaDevices&&navigator.mediaDevices.addEventListener)navigator.mediaDevices.addEventListener('devicechange',()=>{listDevices().then(()=>{if(T&&!P.list&&!R.on)renderTape();});});

/* ---------- recording ---------- */
function pickMime(){const M=window.MediaRecorder;if(!M)return null;
  for(const m of ['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'])try{if(M.isTypeSupported(m))return m;}catch(e){}return '';}
async function recStart(){
  if(!T||!T.mine||R.on||R.starting)return;
  const mime=pickMime();
  if(mime===null||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){say('This browser can\u2019t record here. Try Chrome or Safari.',true);return;}
  if(PL.on)stopAll();
  R.starting=true;renderTape();
  const c=ac();
  const want={echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1};
  let stream=null;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:P.dev?Object.assign({deviceId:{exact:P.dev}},want):want});}
  catch(e){if(P.dev&&e&&(e.name==='OverconstrainedError'||e.name==='NotFoundError')){try{stream=await navigator.mediaDevices.getUserMedia({audio:want});say('That microphone isn\u2019t connected, so this uses the default one.');}catch(e2){e=e2;}}
    if(!stream){R.starting=false;renderTape();say(e&&e.name==='NotAllowedError'?'The microphone is blocked. Allow it in the browser\u2019s site settings, then try again.':'Couldn\u2019t open the microphone.',true);return;}}
  if(!devices.some(d=>d.label))listDevices();
  const src=c.createMediaStreamSource(stream),merger=c.createChannelMerger(2),dest=c.createMediaStreamDestination();dest.channelCount=2;
  src.connect(merger,0,0);merger.connect(dest);
  const an=c.createAnalyser();an.fftSize=1024;src.connect(an);
  const mon=c.createGain();mon.gain.value=P.mon?1:0;src.connect(mon).connect(c.destination);
  let rec;try{rec=new MediaRecorder(dest.stream,Object.assign({audioBitsPerSecond:128000},mime?{mimeType:mime}:{}));}
  catch(e){try{rec=new MediaRecorder(dest.stream);}catch(e2){stream.getTracks().forEach(x=>x.stop());R.starting=false;renderTape();say('This browser can\u2019t record here. Try Chrome or Safari.',true);return;}}
  const chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
  const tr=stream.getAudioTracks()[0];let inLat=0.01;try{const s=tr.getSettings();if(s&&s.latency>0&&s.latency<0.5)inLat=s.latency;}catch(e){}
  const lag=Math.max(0,Math.min(0.6,(c.outputLatency||0)+(c.baseLatency||0)+inLat));
  rec.start(500);const recAt=c.currentTime;
  await new Promise(r=>setTimeout(r,250));
  const from=curPos()>=tapeLen()?0:curPos(),spb=60/P.bpm,count=P.click&&P.countIn?4*spb:0;
  const T0=c.currentTime+0.12+count;
  // the marker: 2 ms at full scale, on the right channel only (it never reaches the speakers)
  const mk=c.createBuffer(1,Math.round(c.sampleRate*0.002),c.sampleRate);mk.getChannelData(0).fill(0.95);
  const ms=c.createBufferSource();ms.buffer=mk;ms.connect(merger,0,1);ms.start(T0);
  Object.assign(R,{on:true,starting:false,track:arm,stream,nodes:{src,merger,an,mon,ms},rec,chunks,lag,recAt,from,T0,peak:0});
  tr.addEventListener('ended',()=>{if(R.on){say('The microphone was disconnected, so recording stopped.',true);recStop();}});
  startPlayback(from,T0);PL.on=false;
  clicks(true);loop();renderTape();
  say(count?'Count-in\u2026':'Recording. Press \u25cf again to stop.');
}
function meter(){if(!R.on||!R.nodes)return;const an=R.nodes.an,d=new Float32Array(an.fftSize);an.getFloatTimeDomainData(d);let pk=0;for(const v of d)pk=Math.max(pk,Math.abs(v));
  R.peak=Math.max(pk,R.peak*0.85);const m=document.getElementById('rcMeter');if(m){m.firstChild.style.width=Math.min(100,Math.round(Math.sqrt(R.peak)*100))+'%';m.classList.toggle('hot',R.peak>0.95);}
  if(curPos()>=0&&/^Count-in/.test((document.getElementById('rcMsg')||{}).textContent||''))say('Recording. Press \u25cf again to stop.');}
function recStop(){
  if(!R.on)return;const c=ac();const job={track:R.track,lag:R.lag,from:R.from,recAt:R.recAt,T0:R.T0,chunks:R.chunks,rec:R.rec,stream:R.stream,nodes:R.nodes,secs:c.currentTime-R.recAt};
  const endPos=curPos();R.on=false;clearInterval(PL.timer);
  PL.nodes.forEach(n=>{if(n)try{n.s.stop();}catch(e){}});PL.nodes=[];CL.next=null;
  setPos(Math.max(0,endPos));
  job.rec.onstop=()=>finishTake(job);try{job.rec.stop();}catch(e){finishTake(job);}
  for(const k of ['src','merger','an','mon'])try{job.nodes[k].disconnect();}catch(e){}
  job.stream.getTracks().forEach(x=>x.stop());
  renderTape();
}
async function finishTake(job){
  if(job.done)return;job.done=true;
  if(!job.chunks.length||job.secs<1){say('That was under a second, so it wasn\u2019t kept.');return;}
  const type=(job.rec&&job.rec.mimeType)||job.chunks[0].type||'audio/webm';const blob=new Blob(job.chunks,{type});
  let buf;try{buf=await IA12_TAKE.fromBlob(blob);}catch(e){say('Couldn\u2019t read the recording back.',true);return;}
  // find the marker
  let m=-1;if(buf.numberOfChannels>1){const d=buf.getChannelData(1);for(let i=0;i<d.length;i++)if(Math.abs(d[i])>0.3){m=i;break;}}
  const mSec=m>=0?m/buf.sampleRate:Math.max(0,job.T0-job.recAt);
  const t=trk(job.track),old=t.take;
  const pend='p'+Date.now();keepBuf(pend,buf,'rec');
  Object.assign(t,{take:'',pend,start:mSec+job.lag-job.from,kind:'rec',nudge:0,saving:0,name:t.name||'Track '+(job.track+1)});
  // next take goes on the next empty track
  const nx=T.tracks.findIndex(x=>!x.take&&!x.pend);if(nx>=0)arm=nx;
  renderTape();
  if(m<0)say('Lined up by estimate. Use Line up on the track if it sounds off.');
  await storeTrack(t,blob,type,buf.duration,old);
}
async function storeTrack(t,blob,type,secs,old){
  const tapeId=T.id,key='a'+tapeId+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  try{
    await audioPut(key,{blob,type,secs,tape:tapeId,at:Date.now()});
    const b=BUF.get(t.pend);BUF.delete(t.pend);BUF.set(key,b);
    t.take=key;t.pend=null;t.secs=secs;delete t.saving;
    if(T&&T.id===tapeId){await saveNow();if(old)delTake(old);renderTape();}
    keepSafe();
  }catch(e){
    delete t.saving;t.failed={blob,type,secs,old};
    say('Couldn\u2019t keep that track on this device (it may be out of space). Download it so it isn\u2019t lost.',true);
    renderTape();const head=root.querySelector(`[data-tr="${T.tracks.indexOf(t)}"] .more`);
    if(head)head.insertAdjacentHTML('afterbegin','<button type="button" class="rc-lnk" data-a="retry">Try again</button><button type="button" class="rc-lnk" data-a="dlraw">Download it</button>');
  }
}

/* ---------- bringing in voice memos and other audio files ---------- */
const EXT={m4a:'audio/mp4',mp4:'audio/mp4',aac:'audio/aac',mp3:'audio/mpeg',wav:'audio/wav',flac:'audio/flac',ogg:'audio/ogg',webm:'audio/webm'};
async function importFile(file,i){
  if(!T||!T.mine)return;
  const ext=(file.name.split('.').pop()||'').toLowerCase();
  let type=(file.type||'').toLowerCase();if(!/^audio\//.test(type)||type==='audio/x-caf')type=EXT[ext]||type;
  if(ext==='caf'||type==='audio/x-caf'){say('That file is a .caf. In Voice Memos, use Share > Save to Files (it saves an .m4a), then try that.',true);return;}
  if(!/^audio\//.test(type)){say('That doesn\u2019t look like an audio file.',true);return;}
  if(file.size>60*1024*1024){say('That file is over 60 MB. Try a shorter one.',true);return;}
  if(i==null){i=T.tracks.findIndex(t=>!t.take&&!t.pend);if(i<0)i=arm;}
  say('Reading the file\u2026');
  let buf;try{buf=await IA12_TAKE.fromBlob(file);}catch(e){say('This browser can\u2019t play that file. An .m4a, .mp3 or .wav works best.',true);return;}
  if(PL.on)stopAll();
  const t=trk(i),old=t.take,pend='p'+Date.now();keepBuf(pend,buf,'file');
  Object.assign(t,{take:'',pend,start:0,kind:'file',nudge:0,saving:0,name:(t.take||t.pend)&&t.name?t.name:file.name.replace(/\.[^.]+$/,'').slice(0,40)});
  if(!(T.tracks.filter(x=>x.take||x.pend).length>1)&&/^New tape/.test(T.title)){T.title=file.name.replace(/\.[^.]+$/,'').slice(0,120);}
  const nx=T.tracks.findIndex(x=>!x.take&&!x.pend);if(nx>=0)arm=nx;
  renderTape();say('');
  await storeTrack(t,new Blob([file],{type}),type,buf.duration,old);
}

/* ---------- download the mix ---------- */
async function download(){
  const L=tapeLen();if(!L)return;say('Making the file\u2026');
  try{const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;const sr=ac().sampleRate;const tail=T.tracks.some(t=>audible(t)&&fxOf(t).space>0.02)?4:0;const oc=new O(2,Math.ceil((L+tail)*sr),sr);
    T.tracks.forEach(t=>{if(audible(t))sched(oc,oc.destination,t,0,0);});
    const out=await oc.startRendering();const w=IA12_TAKE.encodeWav(out);
    const a=document.createElement('a');a.href=URL.createObjectURL(w);a.download=(T.title||'Tape').replace(/[\\/:*?"<>|]+/g,'')+'.wav';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('');}
  catch(e){say('Couldn\u2019t make the file.',true);}
}

/* ---------- events ---------- */
const trOf=el=>{const x=el.closest('[data-tr]');return x?+x.dataset.tr:-1;};
let fileFor=null;
root.addEventListener('click',e=>{
  const o=e.target.closest('[data-open]');if(o){openTape(+o.dataset.open);return;}
  const rs=e.target.closest('[data-restore]');if(rs){restore(rs.dataset.restore);return;}
  const lane=e.target.closest('.rc-lane');
  if(lane&&T&&!R.on){const r=lane.getBoundingClientRect();const p=(e.clientX-r.left)/r.width*scaleLen();setPos(Math.min(p,tapeLen()));if(PL.on)restartAt();movePh();if(!PL.on)renderTape();return;}
  const b=e.target.closest('[data-a]');if(!b||b.tagName==='INPUT')return;const a=b.dataset.a,i=trOf(b);
  if(a==='new')newTape();
  else if(a==='pick'){fileFor=null;document.getElementById('rcFile').click();}
  else if(a==='list'){stopAll();P.list=true;keep();loadList().then(render);render();}
  else if(a==='home'){setPos(0);if(PL.on)restartAt();movePh();if(!PL.on)renderTape();}
  else if(a==='play')play();
  else if(a==='rec'){R.on?recStop():recStart();}
  else if(a==='arm'&&i>=0&&!R.on){arm=i;renderTape();}
  else if((a==='mute'||a==='solo')&&i>=0){trk(i)[a]=!trk(i)[a];liveMix();save();renderTape();}
  else if(a==='import'&&i>=0){fileFor=i;document.getElementById('rcFile').click();}
  else if(a==='clear'&&i>=0){if(T._clear!==i){T._clear=i;renderTape();return;}T._clear=null;const t=trk(i),old=t.take;BUF.delete(t.pend);Object.assign(t,{take:'',pend:null,start:0,nudge:0,mute:false,solo:false});if(PL.on)restartAt();saveNow().then(()=>delTake(old));arm=i;renderTape();}
  else if(a==='retry'&&i>=0){const t=trk(i),f=t.failed;if(f){delete t.failed;t.saving=0;renderTape();storeTrack(t,f.blob,f.type,f.secs,f.old);}}
  else if(a==='dlraw'&&i>=0){const f=trk(i).failed;if(f){const x=document.createElement('a');x.href=URL.createObjectURL(f.blob);x.download=(T.title||'Track')+' track '+(i+1)+(/mp4/.test(f.type)?'.m4a':'.webm');document.body.appendChild(x);x.click();x.remove();}}
  else if(a==='dl')download();
  else if(a==='dltracks')saveToFiles();
  else if(a==='fxreset'&&i>=0){trk(i).fx={space:0,tape:0,tone:0};liveMix();save();renderTape();}
  else if(a==='folder')folderPick();
  else if(a==='reconnect')folderReconnect();
  else if(a==='browser')useBrowser();
  else if(a==='skin'){P.skin=b.dataset.v==='tape'?'tape':'';keep();render();}
  else if(a==='where'){P.store='';keep();render();}
  else if(a==='deltape'){if(!T._del){T._del=true;renderTape();return;}const id=T.id,keys=T.tracks.map(t=>t.take).filter(Boolean);stopAll();
    const dir=T.dir;removeTapeDir(dir);tapeDel(id).then(()=>Promise.all(keys.map(delTake))).then(()=>{keys.forEach(k=>BUF.delete(k));LIST.items=LIST.items.filter(x=>x.id!==id);T=null;P.tape=0;P.list=true;delete P.pos[id];keep();render();say('Tape deleted.');}).catch(()=>say('Couldn\u2019t delete it.',true));}
});
root.addEventListener('input',e=>{
  const el=e.target;if(!T)return;const f=el.dataset.f,i=trOf(el);
  if(el.id==='rcTitle'){T.title=el.value;save();return;}
  if(i<0||!(f||el.dataset.fx))return;const t=trk(i);
  if(f==='name'){t.name=el.value;save();return;}
  if(f==='vol'||f==='pan'){t[f]=+el.value;liveMix();save();return;}
  if(el.dataset.fx){t.fx=Object.assign(fxOf(t),{[el.dataset.fx]:+el.value});liveMix();save();return;}
  if(f==='nudge'){t.nudge=+el.value;const nv=el.parentNode.querySelector('.nv');if(nv)nv.textContent=(t.nudge>0?'+':'')+t.nudge+' ms';draw(i);save();}
});
root.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='rcFile'){const f=el.files&&el.files[0];el.value='';if(!f)return;if(!T||P.list)newTape(f);else importFile(f,fileFor);return;}
  if(el.dataset.f==='nudge'){restartAt();return;}
  const o=el.dataset.o;if(!o)return;
  if(o==='click'){P.click=el.checked;keep();if(P.click&&(PL.on||R.on))clicks(true);renderTape();}
  else if(o==='countIn'){P.countIn=el.checked;keep();}
  else if(o==='bpm'){P.bpm=Math.max(40,Math.min(260,Math.round(+el.value)||90));keep();save();}
  else if(o==='dev'){P.dev=el.value;keep();}
  else if(o==='mon'){P.mon=el.checked;keep();if(R.nodes&&R.on)R.nodes.mon.gain.setTargetAtTime(P.mon?1:0,ac().currentTime,0.02);if(P.mon)say('You\u2019ll hear yourself through the app. Use headphones, or it will howl.');}
});
/* drop a file on a track, or anywhere */
let dragOn=null;
document.addEventListener('dragover',e=>{if(!CAN||!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();
  const tr=e.target.closest&&e.target.closest('[data-tr]');if(dragOn&&dragOn!==tr)dragOn.classList.remove('drop');dragOn=tr;if(tr)tr.classList.add('drop');
  const d=document.getElementById('rcDrop');if(d)d.classList.add('on');});
document.addEventListener('dragleave',e=>{if(e.target===document.documentElement||!e.relatedTarget){if(dragOn)dragOn.classList.remove('drop');const d=document.getElementById('rcDrop');if(d)d.classList.remove('on');}});
document.addEventListener('drop',e=>{if(!CAN||!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();
  if(dragOn)dragOn.classList.remove('drop');const tr=e.target.closest&&e.target.closest('[data-tr]');dragOn=null;
  const f=e.dataTransfer.files[0];if(!T||P.list)newTape(f);else importFile(f,tr?+tr.dataset.tr:null);});
document.addEventListener('keydown',e=>{
  if(!T||P.list||e.metaKey||e.ctrlKey||e.altKey)return;const tg=e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
  if(e.code==='Space'){e.preventDefault();play();}
  else if(e.key==='r'||e.key==='R'){if(CAN&&T.mine){e.preventDefault();R.on?recStop():recStart();}}
});
window.addEventListener('resize',()=>{if(T&&!P.list)drawAll();});
window.addEventListener('beforeunload',e=>{if(R.on||(T&&T.tracks.some(t=>t.saving!=null||t.failed))){e.preventDefault();e.returnValue='';}});

/* ---------- start: the last tape you had open, else the last tape you had open, else your list ---------- */
(async()=>{
  await folderInit();await loadList();listDevices();
  if(P.tape&&!P.list&&LIST.items.some(x=>x.id===P.tape)){await openTape(P.tape);return;}
  P.list=true;render();
})();
})();
