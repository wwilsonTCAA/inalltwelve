/* In All Twelve: plays a recorded take (docs/RECORDING-PLAN.md).
   A take is one audio file with two channels that are never mixed on the way in: left = the player's microphone,
   right = the band, captured straight from the app's own sound (not through the microphone). This player lines the
   two up (the microphone hears the player a little after the band left the app), sets their levels and plays them
   together. It also renders the same mix to a WAV file for download.
   Used by the fretboard map (chord-map/record.js) and the teacher's student page (students.php).
   window.IA12_TAKE = { load(url), play(buf, opts), stop(), pos(), seek(s), playing(), wav(buf, opts), lineUp(buf), dur(buf) }
   opts: {shift: seconds the microphone is moved earlier, g: guitar level 0..1.5, b: band level 0..1.5, onEnd} */
(function(){
'use strict';
let ac=null,cur=null;
function ctx(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ac=new A();}if(ac.state==='suspended')ac.resume();return ac;}
async function load(url){
  const r=await fetch(url,{credentials:'same-origin'});if(!r.ok)throw new Error('http '+r.status);
  const ab=await r.arrayBuffer();const c=ctx();if(!c)throw new Error('no audio');
  return await new Promise((res,rej)=>{const p=c.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej);});
}
function fromBlob(blob){return blob.arrayBuffer().then(ab=>{const c=ctx();return new Promise((res,rej)=>{const p=c.decodeAudioData(ab,res,rej);if(p&&p.then)p.then(res,rej);});});}
/* the two channels as their own mono buffers, the microphone moved `shift` seconds earlier */
function split(c,buf,shift){
  const sr=buf.sampleRate,n=buf.length,sh=Math.round(Math.max(-1,Math.min(1,shift||0))*sr);
  const g=c.createBuffer(1,n,sr),b=c.createBuffer(1,n,sr);
  const mic=buf.getChannelData(0),band=buf.numberOfChannels>1?buf.getChannelData(1):new Float32Array(n);
  const gd=g.getChannelData(0);
  if(sh>=0)gd.set(mic.subarray(sh));else gd.set(mic.subarray(0,n+sh),-sh);
  b.getChannelData(0).set(band);
  return {g,b};
}
function graph(c,buf,o,dest){
  const {g,b}=split(c,buf,o.shift);
  const sg=c.createBufferSource(),sb=c.createBufferSource();sg.buffer=g;sb.buffer=b;
  const gg=c.createGain(),gb=c.createGain();gg.gain.value=o.g==null?1:o.g;gb.gain.value=o.b==null?0.8:o.b;
  sg.connect(gg).connect(dest);sb.connect(gb).connect(dest);
  return {sg,sb,gg,gb};
}
function stop(){if(!cur)return;const x=cur;cur=null;try{x.n.sg.onended=null;x.n.sg.stop();x.n.sb.stop();}catch(e){}}
function play(buf,o,from){
  stop();const c=ctx();if(!c)return false;o=o||{};
  const n=graph(c,buf,o,c.destination);const at=c.currentTime+0.05,off=Math.max(0,Math.min(buf.duration-0.05,from||0));
  n.sg.start(at,off);n.sb.start(at,off);
  const me={n,at,off,buf,o};cur=me;
  n.sg.onended=()=>{if(cur===me){cur=null;if(o.onEnd)o.onEnd();}};
  return true;
}
function pos(){if(!cur)return 0;return Math.max(0,cur.off+(ac.currentTime-cur.at));}
function levels(g,b){if(!cur)return;const t=ac.currentTime;if(g!=null)cur.n.gg.gain.setTargetAtTime(g,t,0.03);if(b!=null)cur.n.gb.gain.setTargetAtTime(b,t,0.03);}
/* the whole mix as a 16-bit stereo WAV (both parts in the middle; plays anywhere) */
async function wav(buf,o){
  o=o||{};const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  const oc=new O(2,buf.length,buf.sampleRate);const n=graph(oc,buf,o,oc.destination);n.sg.start(0);n.sb.start(0);
  const out=await new Promise((res,rej)=>{const p=oc.startRendering();if(p&&p.then)p.then(res,rej);else oc.oncomplete=e=>res(e.renderedBuffer);});
  return encodeWav(out);
}
/* a 16-bit stereo WAV of a rendered AudioBuffer, scaled down only if it would clip */
function encodeWav(out){
  const L=out.getChannelData(0),R=out.numberOfChannels>1?out.getChannelData(1):L,len=out.length;
  let peak=0;for(let i=0;i<len;i++){const a=Math.abs(L[i]),b=Math.abs(R[i]);if(a>peak)peak=a;if(b>peak)peak=b;}
  const k=peak>0.98?0.98/peak:1;
  const dv=new DataView(new ArrayBuffer(44+len*4));const s=(p,t)=>{for(let i=0;i<t.length;i++)dv.setUint8(p+i,t.charCodeAt(i));};
  s(0,'RIFF');dv.setUint32(4,36+len*4,true);s(8,'WAVE');s(12,'fmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,2,true);
  dv.setUint32(24,out.sampleRate,true);dv.setUint32(28,out.sampleRate*4,true);dv.setUint16(32,4,true);dv.setUint16(34,16,true);s(36,'data');dv.setUint32(40,len*4,true);
  let p=44;for(let i=0;i<len;i++){for(const ch of [L,R]){const v=Math.max(-1,Math.min(1,ch[i]*k));dv.setInt16(p,v<0?v*0x8000:v*0x7fff,true);p+=2;}}
  return new Blob([dv],{type:'audio/wav'});
}
/* send an audio file to the account in pieces of 1.5 MB (api/takes.php), so a big one never hits the server's upload limit.
   start: the fields of api/takes.php's 'start' (mime, secs, tape, ...). Resolves to the finished take. */
async function upload(blob,start,onPct){
  const post=async(body,q)=>{const r=await fetch('/api/takes.php'+(q||''),{method:'POST',credentials:'same-origin',
      headers:{'Content-Type':body instanceof Blob?'application/octet-stream':'application/json'},body:body instanceof Blob?body:JSON.stringify(body)});
    let j=null;try{j=await r.json();}catch(e){}
    if(!r.ok||!j||!j.ok){const e=new Error((j&&j.why)||('http '+r.status));e.have=j&&j.have;e.status=r.status;throw e;}return j;};
  const s=await post(Object.assign({do:'start'},start));
  const id=s.id,size=blob.size,PIECE=1536*1024;let at=0,tries=0;
  while(at<size){
    try{const r=await post(blob.slice(at,at+PIECE),`?do=chunk&id=${id}&at=${at}`);at=r.have;tries=0;}
    catch(e){if(e.have!=null&&e.status===409){at=e.have;continue;}if(++tries>3)throw e;await new Promise(r=>setTimeout(r,800*tries));}
    if(onPct)onPct(Math.round(at/size*100));
  }
  const d=await post({do:'done',id,secs:start.secs});
  return d.take;
}
/* "Line up for me": compare where notes start in the two channels (first 40 seconds) and find the delay, 0 to 600 ms,
   at which they agree best. Works best when the microphone also heard a little of the band (no headphones).
   Returns seconds, or null when nothing stands out. */
function lineUp(buf){
  if(buf.numberOfChannels<2)return null;
  const sr=buf.sampleRate,hop=Math.round(sr/1000),N=Math.min(buf.length,sr*40),F=Math.floor(N/hop);
  const env=ch=>{const d=buf.getChannelData(ch),e=new Float32Array(F);let prev=0;
    for(let f=0;f<F;f++){let s=0;for(let i=f*hop,j=i+hop;i<j;i++)s+=d[i]*d[i];const v=Math.log(1e-9+s/hop);e[f]=Math.max(0,v-prev);prev=v;}return e;};
  const m=env(0),b=env(1);let best=-1,bi=0,sum=0,cnt=0;
  for(let lag=0;lag<=600;lag++){let s=0;for(let f=0;f+lag<F;f++)s+=b[f]*m[f+lag];sum+=s;cnt++;if(s>best){best=s;bi=lag;}}
  const mean=sum/cnt;if(!(best>mean*1.6))return null;
  return bi/1000;
}
window.IA12_TAKE={load,fromBlob,encodeWav,upload,play,stop,pos,seek:(s)=>{if(cur){const c=cur;play(c.buf,c.o,s);}},playing:()=>!!cur,levels,wav,lineUp,ctx};
})();
