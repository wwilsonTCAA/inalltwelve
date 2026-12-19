/* In All Twelve: backing band.
   Drums, walking bass and piano comping, generated live from the song's chords and scheduled on the
   Web Audio clock a little ahead of time, so the sound and the neck stay together.
   Guitar comping and the topline (the melody a member writes on the Progression chart) play through the same
   bus; the main script supplies the guitar strum and the topline's notes.
   Sounds: drums from Big Rusty Drums by Karoryfer Samples (CC0); upright bass and piano from the
   FluidR3 GM SoundFont by Frank Wen (CC BY 3.0), as rendered by Benjamin Gleitzman's midi-js-soundfonts.
   The main script builds it with makeBand({...}), passing the audio context, state and helpers it needs. */
window.makeBand=function(E){
'use strict';
const {ensureAC,makeIR,follow,curSong,songColor,colorOf,rootName,pcOf}=E;
const KITS={drums:'sounds/drums.json',bass:'sounds/bass.json',piano:'sounds/piano.json'};
const NAMES={C:0,Db:1,D:2,Eb:3,E:4,F:5,Gb:6,G:7,Ab:8,A:9,Bb:10,B:11};
const bank={drums:null,bass:null,piano:null};let loading=null,failed=false;
let bus=null,out=null,inst={};
const GROOVES=[
  {id:'swing',name:'Swing'},{id:'swing2',name:'Two-feel'},{id:'ballad',name:'Ballad'},{id:'waltz',name:'Jazz waltz'},
  {id:'bossa',name:'Bossa'},{id:'even8',name:'Even 8ths'},{id:'funk',name:'Funk'},{id:'reggae',name:'Reggae'}];
const SWUNG={swing:1,swing2:1,ballad:1,waltz:1};

function b64buf(b64){const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer;}
const decode=ab=>new Promise((res,rej)=>E.AC().decodeAudioData(ab,res,rej));
function load(){
  if(bank.drums&&bank.bass&&bank.piano)return Promise.resolve(true);
  if(loading)return loading;if(!ensureAC())return Promise.resolve(false);
  loading=Promise.all(Object.entries(KITS).map(async([k,url])=>{
    const r=await fetch(url);if(!r.ok)throw new Error('http '+r.status);const j=await r.json();
    if(k==='drums'){const m={};await Promise.all(Object.entries(j).map(async([key,b64])=>{const [p,l,rr]=key.split(':');const buf=await decode(b64buf(b64));((m[p]=m[p]||[])[+l]=m[p][+l]||[])[+rr]=buf;}));bank.drums=m;}
    else{const m=new Map();await Promise.all(Object.entries(j).map(async([key,b64])=>{const mt=/^([A-G]b?)(\d)$/.exec(key);if(!mt)return;m.set((+mt[2]+1)*12+NAMES[mt[1]],await decode(b64buf(b64)));}));bank[k]=m;}
  })).then(()=>true).catch(()=>{failed=true;return false;}).finally(()=>{loading=null;});
  return loading;
}
function ensureBus(){
  if(bus)return;
  bus=E.AC().createGain();bus.gain.value=0.9;
  // a gentle limiter so a loud bar never clips
  try{const lim=E.AC().createDynamicsCompressor();lim.threshold.value=-4;lim.knee.value=6;lim.ratio.value=8;lim.attack.value=0.003;lim.release.value=0.15;bus.connect(lim).connect(E.AC().destination);out=lim;}catch(e){bus.connect(E.AC().destination);out=bus;}
  let rev=null;try{rev=E.AC().createConvolver();rev.buffer=makeIR(1.6);const wet=E.AC().createGain();wet.gain.value=0.22;rev.connect(wet).connect(bus);}catch(e){rev=null;}
  for(const k of CHANNELS){const g=E.AC().createGain();g.connect(bus);inst[k]={g};
    if(rev&&k!=='bass'){const s=E.AC().createGain();s.gain.value=k==='drums'?0.25:k==='guitar'?0.35:0.5;g.connect(s).connect(rev);}}
  applyMix();
}
const CHANNELS=['drums','bass','piano','guitar','lead','phrase'];
function mixState(){const b=E.state().band||(E.state().band={});b.mix=Object.assign({drums:0.8,bass:1,piano:0.8,guitar:0.8,lead:1.2,phrase:1.2},b.mix||{});b.mute=b.mute||{};return b;}
function applyMix(){if(!bus)return;const b=mixState();for(const k in inst)inst[k].g.gain.setTargetAtTime(b.mute[k]?0:b.mix[k],E.AC().currentTime,0.03);}

/* ---------- voices ---------- */
const live=new Set();
function play(buf,dest,t,gain,dur,rate){
  const s=E.AC().createBufferSource();s.buffer=buf;if(rate&&rate!==1)s.playbackRate.value=rate;
  const g=E.AC().createGain();g.gain.value=0;s.connect(g).connect(dest);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+0.004);
  if(dur){const end=t+dur;g.gain.setValueAtTime(gain,end);g.gain.setTargetAtTime(0,end,0.05);s.start(t);s.stop(end+0.4);}
  else{s.start(t);}
  live.add(s);s.onended=()=>live.delete(s);
}
const rr={};
/* drum-kit mixer groups */
const KIT_GROUP={kick:'kick',snare:'snare',side:'snare',brush:'snare',hat:'hat',chik:'hat',hatopen:'hat',ride:'ride',bell:'ride',rideb:'ride',crash:'crash'};
function drum(p,t,vel){
  const L=bank.drums&&bank.drums[p];if(!L)return;
  const li=Math.min(L.length-1,Math.max(0,Math.round(vel*(L.length-1)+(Math.random()-0.5)*0.4)));
  const layer=L[li];const k=p+li;rr[k]=((rr[k]||0)+1)%layer.length;
  const kit=(E.state().band&&E.state().band.kit)||{};const grp=KIT_GROUP[p]||p;
  play(layer[rr[k]],inst.drums.g,t,(0.25+0.75*vel)*(kit[grp]!=null?kit[grp]:1),0);
}
function pitched(k,midi,t,vel,dur,ch){
  const m=bank[k];if(!m)return;let n=midi,rate=1;
  if(!m.has(n)){const keys=[...m.keys()];const near=keys.reduce((a,b)=>Math.abs(b-n)<Math.abs(a-n)?b:a);rate=Math.pow(2,(n-near)/12);n=near;}
  play(m.get(n),inst[ch||k].g,t,(k==='piano'?0.6:1.1)*(0.35+0.65*vel),dur,rate);
}

/* ---------- harmony helpers ---------- */
function chordInfo(song,ci){
  const ch=song.chords[ci];const col=colorOf(ch.q,songColor(song,ci));
  const root=pcOf(rootName(E.ctx(),ch));
  const tones=col.tones.map(t=>({pc:(root+t.s)%12,d:t.d,req:t.req,s:t.s}));
  return {root,tones,q:ch.q,third:tones.find(t=>t.d===3),fifth:tones.find(t=>t.d===5),seventh:tones.find(t=>t.d===7)};
}
const near=(pc,prev,lo,hi)=>{let best=null;for(let m=lo;m<=hi;m++)if(((m%12)+12)%12===pc&&(best===null||Math.abs(m-prev)<Math.abs(best-prev)))best=m;return best===null?lo+pc:best;};
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function scalePcs(info){
  // the chord's own notes plus diatonic passing tones from the key, for walking lines
  const s=new Set(info.tones.map(t=>t.pc));
  if(E.ctx()&&E.ctx().members)E.ctx().members.forEach(p=>s.add(p));
  return [...s];
}

/* ---------- the band's memory between bars ---------- */
let bassPrev=40,voicePrev=null;
/* On the bass map the line stays inside the box the player picked: E.bassBox(ci) gives the MIDI notes that box can
   reach (a fret either side included, so chromatic approach notes still fit). null = the usual low register. */
let bassOK=null;
function nb(pc,prev,lo,hi){
  if(!bassOK||!bassOK.length)return near(pc,prev,lo,hi);
  let best=null;for(const m of bassOK)if(((m%12)+12)%12===pc&&(best===null||Math.abs(m-prev)<Math.abs(best-prev)))best=m;
  if(best!==null)return best;
  const m=near(pc,prev,bassOK[0],bassOK[bassOK.length-1]);return m;
}

/* Bar context: beats, chord per beat, next chord, flags */
function barCtx(entry,nextEntry,song,n){
  const beats=entry.beats;const at=[];const rest=[];
  // the chord sounding at each beat (a chord shorter than a beat counts on the beat it starts in)
  for(let i=0;i<beats;i++){let t=0,pick=entry.slots[entry.slots.length-1];for(const sl of entry.slots){if(i<t+sl[1]-1e-9){pick=sl;break;}t+=sl[1];}at.push(pick[0]);rest.push(!!pick[2]);}
  const infos={};const info=ci=>infos[ci]||(infos[ci]=chordInfo(song,ci));
  const nextCi=nextEntry?nextEntry.slots[0][0]:at[0];
  return {beats,at,rest,info,nextCi,n,secStart:entry.b===0,secEnd:!!entry.last};
}

/* ---------- grooves: each returns events {t (beats), k:'d'|'b'|'p', p|m|ns, v, d} ---------- */
function walk(c,ev,opts){
  const steps=opts&&opts.two?[0,2]:[...Array(c.beats).keys()];
  steps.forEach((i,si)=>{
    const ci=c.at[i];if(c.rest[i])return;const inf=c.info(ci);
    const nxtBeat=si+1<steps.length?steps[si+1]:c.beats;
    const tgtCi=nxtBeat<c.beats?c.at[nxtBeat]:c.nextCi;const tgt=c.info(tgtCi).root;
    const changing=tgtCi!==ci||nxtBeat>=c.beats;
    let pc,why;
    const first=i===0||c.at[i-1]!==ci;
    if(first){pc=inf.root;why='root';}
    else if(opts&&opts.two){pc=(inf.fifth||inf.tones[0]).pc;why='five';}
    else if(changing&&nxtBeat===i+1){
      // approach the next root: half step above or below, or its fifth
      pc=rnd([(tgt+1)%12,(tgt+11)%12,(tgt+11)%12,(tgt+7)%12]);why=pc===(tgt+1)%12?'appAbove':pc===(tgt+11)%12?'appBelow':'appFifth';
    }else{
      const pool=Math.random()<0.65?inf.tones.filter(t=>t.d!==1&&t.d<=7).map(t=>t.pc):scalePcs(inf);
      const tgtM=nb(tgt,bassPrev,28,52);const dir=Math.sign(tgtM-bassPrev)||rnd([1,-1]);
      const cands=pool.map(p=>nb(p,bassPrev+dir*3,28,52)).filter(m=>m!==bassPrev);
      cands.sort((a,b)=>Math.abs(a-(bassPrev+dir*3))-Math.abs(b-(bassPrev+dir*3)));
      const m=cands[0]!=null?cands[0]:bassPrev;bassPrev=m;
      ev.push({t:i,k:'b',m,ci,nci:tgtCi,why:((m%12)+12)%12===inf.root?'rootAgain':inf.tones.some(t=>t.pc===((m%12)+12)%12)?'ct':'step',v:0.6+Math.random()*0.15,d:(nxtBeat-i)*0.92});return;
    }
    const m=nb(pc,first?bassPrev-2:bassPrev,28,52);bassPrev=m;
    ev.push({t:i,k:'b',m,ci,nci:tgtCi,why,v:first?0.8:0.65+Math.random()*0.1,d:(nxtBeat-i)*0.92});
    // two-feel pickup: a skip note into the next chord now and then
    if(opts&&opts.two&&si===steps.length-1&&Math.random()<0.3){const pm=nb((tgt+rnd([1,11]))%12,bassPrev,28,52);ev.push({t:3.5,k:'b',m:pm,ci,nci:c.nextCi,why:'pickup',v:0.5,d:0.4});}
  });
}
function pattBass(c,ev,hits){
  // hits: [beat, 'r'|'5'|'8'|'b7'|'a' (approach), length]
  hits.forEach(([t,w,d])=>{
    const i=Math.floor(t);if(i>=c.beats)return;const ci=c.at[i];if(c.rest[i])return;const inf=c.info(ci);
    const nci=i+1<c.beats?c.at[i+1]:c.nextCi,tgt=c.info(nci).root;
    const pc=w==='r'||w==='8'?inf.root:w==='5'?(inf.fifth||inf.tones[0]).pc:w==='b7'?(inf.seventh||inf.fifth||inf.tones[0]).pc:(tgt+rnd([1,11]))%12;
    let m=nb(pc,bassPrev,28,50);let up=false;if(w==='8'&&(!bassOK||bassOK.includes(m+12))){m=Math.min(m+12,bassOK?99:55);up=true;}if(w==='r'&&(t===0||c.at[i-1]!==ci))m=nb(pc,36,28,47);
    const why=w==='r'?(t===0||(t%1===0&&i>0&&c.at[i-1]!==ci)?'root':'rootAgain'):w==='5'?'five':w==='8'?(up?'oct':'octBox'):w==='b7'?'b7':pc===(tgt+1)%12?'appAbove':'appBelow';
    bassPrev=up?m-12:m;ev.push({t,k:'b',m,ci,nci,why,v:t===0?0.8:0.65,d});
  });
}
function voicing(inf){
  let ts=inf.tones.slice();
  if(ts.length>=4)ts=ts.filter(t=>t.d!==1);                  // rootless: the bass has the root
  if(ts.length>4)ts=ts.filter(t=>!(t.d===5&&!t.req));
  const center=voicePrev?voicePrev.reduce((a,b)=>a+b,0)/voicePrev.length:62;
  let ns=ts.map(t=>near(t.pc,center,52,76)).sort((a,b)=>a-b);
  ns=[...new Set(ns)];
  while(ns.length>1&&ns[ns.length-1]-ns[0]>14){ns[ns.length-1]-=12;ns.sort((a,b)=>a-b);}
  voicePrev=ns;return ns;
}
function comp(c,ev,hits,vel){
  hits.forEach(([t,d])=>{
    const i=Math.floor(t);if(i>=c.beats||c.rest[i])return;
    // an offbeat hit just before a chord change anticipates the next chord
    const ai=t%1&&i+1<c.beats?i+1:i;const ci=c.at[t%1?Math.min(ai,c.beats-1):i];
    ev.push({t,k:'p',ns:voicing(c.info(ci)),v:(vel||0.55)+Math.random()*0.12,d});
  });
}
const SW_COMP=[[[1.5,0.4]],[[0,0.9],[2.5,0.4]],[[1.5,0.4],[3,0.8]],[[0,0.4],[1.5,1.2]],[[2.5,0.4]],[[1,0.3],[2.5,0.4]],[[0,1.6]],[[3.5,0.4]]];
function chordChanges(c){const ch=[];for(let i=1;i<c.beats;i++)if(c.at[i]!==c.at[i-1])ch.push(i);return ch;}
const G={
  swing(c,ev){
    const B=c.beats;
    for(let i=0;i<B;i++){ev.push({t:i,k:'d',p:'ride',v:i%2?0.62:0.5});if(i%2)ev.push({t:i,k:'d',p:'chik',v:0.55});ev.push({t:i,k:'d',p:'kick',v:0.12});}
    for(let i=1;i<B;i+=2)ev.push({t:i+0.5,k:'d',p:'ride',v:0.32});
    if(Math.random()<0.35)ev.push({t:rnd([1.5,2.5,3.5]),k:'d',p:'snare',v:0.18});
    if(c.secEnd&&B===4){ev.push({t:2.5,k:'d',p:'snare',v:0.35},{t:3,k:'d',p:'snare',v:0.45},{t:3.5,k:'d',p:'snare',v:0.55});}
    if(c.secStart&&c.n>0)ev.push({t:0,k:'d',p:'crash',v:0.45},{t:0,k:'d',p:'kick',v:0.5});
    walk(c,ev);
    const chg=chordChanges(c);
    comp(c,ev,chg.length?[[0,0.5],...chg.map(i=>[i-0.5,0.6])]:rnd(SW_COMP));
  },
  swing2(c,ev){
    const B=c.beats;
    for(let i=0;i<B;i++){ev.push({t:i,k:'d',p:'ride',v:i%2?0.55:0.45});if(i%2)ev.push({t:i,k:'d',p:'chik',v:0.5});}
    for(let i=1;i<B;i+=2)ev.push({t:i+0.5,k:'d',p:'ride',v:0.28});
    if(c.secStart&&c.n>0)ev.push({t:0,k:'d',p:'crash',v:0.4});
    walk(c,ev,{two:B===4});if(B!==4)walk(c,ev);
    const chg=chordChanges(c);comp(c,ev,chg.length?[[0,0.5],...chg.map(i=>[i-0.5,0.6])]:rnd(SW_COMP),0.5);
  },
  ballad(c,ev){
    const B=c.beats;
    for(let i=0;i<B;i++){ev.push({t:i,k:'d',p:'rideb',v:0.35});ev.push({t:i+0.5,k:'d',p:'brush',v:0.15});if(i%2)ev.push({t:i,k:'d',p:'brush',v:0.4},{t:i,k:'d',p:'chik',v:0.35});}
    ev.push({t:0,k:'d',p:'kick',v:0.25});
    walk(c,ev,{two:B===4});if(B!==4)walk(c,ev);
    const chg=chordChanges(c);comp(c,ev,[[0,chg.length?chg[0]-0.1:B-0.2],...chg.map(i=>[i,B-i-0.1])],0.45);
  },
  waltz(c,ev){
    const B=c.beats;
    for(let i=0;i<B;i++)ev.push({t:i,k:'d',p:'ride',v:i===0?0.55:0.45});
    ev.push({t:1.5,k:'d',p:'ride',v:0.3},{t:1,k:'d',p:'chik',v:0.5},{t:0,k:'d',p:'kick',v:0.2});
    if(c.secStart&&c.n>0)ev.push({t:0,k:'d',p:'crash',v:0.4});
    walk(c,ev);
    comp(c,ev,rnd([[[1,0.4],[2,0.4]],[[1,0.9]],[[0.5,0.4],[2,0.6]],[[2,0.5]]]));
  },
  bossa(c,ev){
    const B=c.beats;
    for(let i=0;i<B*2;i++)ev.push({t:i/2,k:'d',p:'hat',v:i%2?0.22:0.4});
    const cl=c.n%2===0?[0,1.5,3]:[1,2.5];cl.forEach(t=>t<B&&ev.push({t,k:'d',p:'side',v:0.55}));
    [[0,0.5],[1.5,0.3],[2,0.5],[3.5,0.3]].forEach(([t,v])=>t<B&&ev.push({t,k:'d',p:'kick',v}));
    pattBass(c,ev,[[0,'r',1.4],[1.5,'r',0.45],[2,'5',1.4],[3.5,'5',0.45]]);
    comp(c,ev,c.n%2===0?[[0,1.3],[1.5,0.4],[3,0.4]]:[[0.5,0.4],[2,1.3],[3.5,0.4]],0.45);
  },
  even8(c,ev){
    const B=c.beats;
    for(let i=0;i<B*2;i++)ev.push({t:i/2,k:'d',p:'hat',v:i%2?0.3:0.5});
    [[0,0.7],[2,0.6],[2.5,0.45]].forEach(([t,v])=>t<B&&ev.push({t,k:'d',p:'kick',v}));
    [1,3].forEach(t=>t<B&&ev.push({t,k:'d',p:'snare',v:0.6}));
    if(c.secStart&&c.n>0)ev.push({t:0,k:'d',p:'crash',v:0.5});
    if(c.secEnd&&B===4)ev.push({t:3.5,k:'d',p:'snare',v:0.5});
    pattBass(c,ev,[[0,'r',0.9],[1,'r',0.45],[1.5,'r',0.45],[2,'5',0.9],[3,'8',0.45],[3.5,'a',0.45]]);
    const chg=chordChanges(c);comp(c,ev,chg.length?[[0,chg[0]-0.1],...chg.map(i=>[i,B-i-0.1])]:[[0,1.4],[1.5,2.3]],0.45);
  },
  /* one drop: kick and rim together on 3, hi-hat 8ths with a lift on the offbeats, bass leaves space on 1,
     guitar and piano skank on 2 and 4 with a piano bubble on the offbeats */
  reggae(c,ev){
    const B=c.beats;
    for(let i=0;i<B*2;i++)ev.push({t:i/2,k:'d',p:'hat',v:i%2?0.4:0.22});
    if(B>=3){ev.push({t:2,k:'d',p:'kick',v:0.75},{t:2,k:'d',p:'side',v:0.7});}else ev.push({t:0,k:'d',p:'kick',v:0.6});
    if(c.secEnd&&B===4)ev.push({t:3.5,k:'d',p:'side',v:0.45},{t:3.75,k:'d',p:'side',v:0.5});
    if(c.secStart&&c.n>0)ev.push({t:0,k:'d',p:'crash',v:0.35});
    pattBass(c,ev,[[0.5,'r',0.9],[1.5,'r',0.4],[2,'5',0.45],[2.5,'8',0.4],[3,'r',0.9]]);
    comp(c,ev,[[1,0.18],[3,0.18]],0.5);
    comp(c,ev,[[0.5,0.12],[1.5,0.12],[2.5,0.12],[3.5,0.12]],0.28);
  },
  funk(c,ev){
    const B=c.beats;
    for(let i=0;i<B*4;i++)ev.push({t:i/4,k:'d',p:'hat',v:i%2?0.12:i%4?0.3:0.45});
    [[0,0.75],[0.75,0.5],[2.5,0.6]].forEach(([t,v])=>t<B&&ev.push({t,k:'d',p:'kick',v}));
    [[1,0.7],[3,0.7],[1.75,0.12],[3.25,0.12]].forEach(([t,v])=>t<B&&ev.push({t,k:'d',p:'snare',v}));
    if(c.secStart&&c.n>0)ev.push({t:0,k:'d',p:'crash',v:0.45});
    pattBass(c,ev,[[0,'r',0.4],[0.75,'r',0.2],[1.5,'8',0.2],[2.5,'r',0.4],[3,'b7',0.2],[3.5,'5',0.2]]);
    comp(c,ev,[[0.5,0.2],[1.75,0.2],[3.5,0.2]],0.42);
  }
};

/* guitar comping: [beat, length, up-strum?] per groove; the grip is the one picked for the chord on the chart */
const GTR={
  swing:c=>[...Array(c.beats).keys()].map(i=>[i,0.3]),
  swing2:c=>[...Array(c.beats).keys()].map(i=>[i,0.3]),
  waltz:c=>[...Array(c.beats).keys()].map(i=>[i,i?0.25:0.5]),
  ballad:c=>{const ch=chordChanges(c);return [[0,(ch[0]||c.beats)-0.1,0,1],...ch.map((i,j)=>[i,(ch[j+1]||c.beats)-i-0.1,0,1])];},
  bossa:c=>c.n%2===0?[[0,0.4],[1,0.4],[1.5,0.4,1],[2.5,0.4,1],[3,0.4]]:[[0.5,0.4,1],[1.5,0.4,1],[2,0.4],[3,0.4],[3.5,0.4,1]],
  even8:()=>[[0,0.9],[1,0.45],[1.5,0.45,1],[2.5,0.45,1],[3,0.45],[3.5,0.4,1]],
  reggae:c=>[...Array(c.beats).keys()].filter(i=>i%2).map(i=>[i,0.14]),
  funk:()=>[[0,0.12],[1,0.12],[1.75,0.1,1],[2.5,0.1,1],[3,0.12],[3.75,0.1,1]]
};
function gtr(c,ev,groove){
  (GTR[groove]||GTR.swing)(c).forEach(([t,d,up,slow])=>{
    if(t>=c.beats)return;const i=Math.floor(t);if(c.rest[i])return;
    ev.push({t,k:'g',ci:c.at[i],v:(t%1?0.5:t%2?0.62:0.7),d,up:!!up,slow:!!slow});});
}

/* What each groove's parts are doing, in words a player can file away and spot again: the bass line's idea and the
   comping rhythm that the player's own instrument (guitar strum, or the piano on the keyboard map) plays. */
const IDEAS={
  swing:{bass:['Walking bass','one note per beat: the root on beat 1, chord tones and scale steps in between, and an approach note on the last beat that leads into the next chord\u2019s root'],
         comp:['Four to the bar','a short chord on every beat, the big-band rhythm-guitar feel']},
  swing2:{bass:['Two-feel','half notes: the root on 1 and the 5th on 3, with a pickup into the next chord now and then. It leaves room before a walk takes over'],
          comp:['Four to the bar','a short chord on every beat over the two-feel bass']},
  ballad:{bass:['Two-feel','half notes: the root on 1 and the 5th on 3, slow and open'],
          comp:['Pads','one long chord for each change, letting it ring']},
  waltz:{bass:['Walking in 3','the root on beat 1, then chord tones or an approach note into the next root'],
         comp:['Waltz comping','a chord on every beat, the first one longer']},
  bossa:{bass:['Bossa root\u2013fifth','the root on 1 and the and of 2, the 5th on 3 and the and of 4: the dotted bossa rhythm, same on every chord'],
         comp:['Bossa comping','a syncopated two-bar pattern, with up-strums on the offbeats']},
  even8:{bass:['Root\u2013fifth\u2013octave','the root on 1 and around 2, the 5th on 3, the octave on 4, then a half-step approach on the and of 4 into the next bar. The same shape on every chord (an ostinato)'],
         comp:['Eighth-note strumming','down on the beats, up-strums on the ands']},
  funk:{bass:['Funk riff (ostinato)','a syncopated riff repeated on every chord: the root on 1 and just before 2, the octave on the and of 2, the root on the and of 3, then the \u266d7 and 5th to close the bar'],
        comp:['Funk chops','short muted stabs on the beat with sixteenth-note up-strums']},
  reggae:{bass:['One-drop bass','beat 1 left empty, the root on the and of 1, then the 5th and octave around beat 3 with the kick and rim'],
          comp:['Skank','short chords on beats 2 and 4 only']}
};

/* ---------- scheduler ---------- */
const B={on:false,queue:[],nextN:0,ready:false};
function swingT(t,groove){if(!SWUNG[groove])return t;const f=t%1;if(Math.abs(f-0.5)<1e-6){const r=follow.swing>=0.5?follow.swing:E.state().bpm>220?0.58:E.state().bpm>170?0.62:0.66;return Math.floor(t)+r;}return t;}
function grooveOf(song){return (E.state().band&&E.state().band.groove&&E.state().band.groove[song.id])||song.groove||IREAL.grooveFor(song.style,'',song.time);}
function barStartBeat(n){
  // n<0: count-in bars
  const ci=(follow.ci!=null?follow.ci:E.state().countIn)||0;const b0=follow.seq[0].beats;
  if(n<0)return (n+ci)*b0;
  const L=follow.seq.length;return follow.countBeats+Math.floor(n/L)*follow.total+follow.seq[n%L].start;
}
function genBar(n){
  const song=curSong();if(!song)return;const groove=grooveOf(song);
  const L=follow.seq.length;if(follow.noLoop&&n>=L)return;const start=barStartBeat(n);
  if(n<0){const b0=follow.seq[0].beats;for(let i=0;i<b0;i++)B.queue.push({at:start+i,k:'d',p:'side',v:i===0?0.75:0.55});return;}
  const e=follow.seq[n%L],nx=follow.seq[(n+1)%L];
  const c=barCtx(e,nx,song,n);
  bassOK=E.bassBox?E.bassBox(c.at[0]):null;
  const ev=[];(G[groove]||G.swing)(c,ev);
  if(E.strum)gtr(c,ev,groove);
  // the topline: notes that start inside this bar, in beats from the top of the chart
  if(song.melody)song.melody.forEach(x=>{if(x.b>=e.start-1e-6&&x.b<e.start+e.beats-1e-6)ev.push({t:x.b-e.start,k:'l',m:x.m,v:x.v||0.8,d:x.l,ph:x.ph||null});});
  // the bar's whole bass line, handed over before it plays, so the page can show it as one steady strip
  if(E.onBassBar){const bl=ev.filter(x=>x.k==='b'&&x.t<c.beats).sort((a,b)=>a.t-b.t);bl.forEach(x=>{x.bar=n;});E.onBassBar(n,bl,e);}
  ev.forEach(x=>{if(x.t>=c.beats)return;x.at=start+swingT(x.t,groove);B.queue.push(x);});
}
function pump(){
  if(!B.on||!B.ready||!follow.on)return;
  const now=follow.clock();const la=document.hidden?1500:160;
  const horizonBeat=(now+la-follow.t0)/follow.beatMs;
  while(barStartBeat(B.nextN)<horizonBeat+0.01)genBar(B.nextN++);
  const keep=[];const spb=follow.beatMs/1000;
  for(const x of B.queue){
    const tMs=follow.t0+x.at*follow.beatMs;
    if(tMs>now+la){keep.push(x);continue;}
    if(tMs<now-30)continue;
    const t=Math.max(E.AC().currentTime,tMs/1000+(E.AC().outputLatency||0));
    if(x.k==='d')drum(x.p,t,x.v);
    else if(x.k==='b'){pitched('bass',x.m,t,x.v,x.d*spb);if(E.onBass)E.onBass(x.m,t,x.d*spb,x.ci,x);}
    else if(x.k==='p')x.ns.forEach((m,i)=>pitched('piano',m,t+i*0.004,x.v,x.d*spb));
    else if(x.k==='g')E.strum(x.ci,t,x.v,x.d*spb,inst.guitar.g,x.up,x.slow);
    else if(x.k==='l'){if(x.ph)phrase(x.m,t,x.v,x.d*spb*0.95,x.ph);else lead(x.m,t,x.v,x.d*spb*0.95);}
  }
  B.queue=keep;
}
/* the topline plays on the piano samples, or a plucked guitar note if they haven't loaded */
/* a phrase (licks in Songs): its own channel and sound. 'tone' is the guitar sound picked in Settings */
function phrase(m,t,v,dur,snd){const ch=inst.phrase.g;
  if(snd==='piano'&&bank.piano)return pitched('piano',m,t,Math.min(1,v*1.25),dur,'phrase');
  if(SYN[snd])return synth(snd,m,t,v,dur,ch);
  if(E.note)E.note(m,t,v*1.1,dur,ch,snd==='tone'||snd==='piano'?null:snd);}
function lead(m,t,v,dur){
  const snd=(E.state().band&&E.state().band.lead)||'piano';
  if(snd==='piano'&&bank.piano)return pitched('piano',m,t,Math.min(1,v*1.25),dur,'lead');
  if(SYN[snd])return synth(snd,m,t,v,dur);
  if(E.note)E.note(m,t,v*1.3,dur,inst.lead.g,snd==='piano'?null:snd);
}
/* built-in topline voices, made from oscillators (no sound files) */
const SYN={lead:1,flute:1,vibes:1};
function synth(kind,m,t,v,dur,dest){
  const A=E.AC(),f=440*Math.pow(2,(m-69)/12),out=A.createGain(),end=t+Math.max(0.12,dur);out.connect(dest||inst.lead.g);
  const osc=(type,fr,det)=>{const o=A.createOscillator();o.type=type;o.frequency.value=fr;if(det)o.detune.value=det;return o;};
  let srcs=[];
  if(kind==='lead'){
    const lp=A.createBiquadFilter();lp.type='lowpass';lp.Q.value=4;lp.frequency.setValueAtTime(f*2,t);lp.frequency.linearRampToValueAtTime(f*7,t+0.04);lp.frequency.setTargetAtTime(f*3,t+0.05,0.2);lp.connect(out);
    srcs=[osc('sawtooth',f,-7),osc('sawtooth',f,7),osc('square',f/2,0)];const mixg=[0.22,0.22,0.1];srcs.forEach((o,i)=>{const g=A.createGain();g.gain.value=mixg[i];o.connect(g).connect(lp);});
    out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(v*0.75,t+0.01);out.gain.setTargetAtTime(v*0.55,t+0.02,0.1);out.gain.setValueAtTime(v*0.55,end);out.gain.setTargetAtTime(0,end,0.05);
  }else if(kind==='flute'){
    const o=osc('sine',f),o2=osc('triangle',f*2),g2=A.createGain();g2.gain.value=0.12;const vib=osc('sine',5.2),vg=A.createGain();vg.gain.setValueAtTime(0,t);vg.gain.linearRampToValueAtTime(f*0.006,t+0.35);vib.connect(vg).connect(o.frequency);vg.connect(o2.frequency);
    o.connect(out);o2.connect(g2).connect(out);srcs=[o,o2,vib];
    out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(v*0.95,t+0.06);out.gain.setValueAtTime(v*0.95,end);out.gain.setTargetAtTime(0,end,0.07);
  }else{ // vibes: a struck bar with a slow tremolo
    const o=osc('sine',f),o2=osc('sine',f*4),g2=A.createGain();g2.gain.setValueAtTime(0.25,t);g2.gain.setTargetAtTime(0,t,0.08);
    const trem=osc('sine',5.5),tg=A.createGain();tg.gain.value=0.18;const am=A.createGain();am.gain.value=0.82;trem.connect(tg).connect(am.gain);
    o.connect(am);o2.connect(g2).connect(am);am.connect(out);srcs=[o,o2,trem];
    out.gain.setValueAtTime(0,t);out.gain.linearRampToValueAtTime(v,t+0.004);out.gain.setTargetAtTime(0,t,Math.min(1.4,0.5+dur*0.4));out.gain.setTargetAtTime(0,end,0.15);
  }
  srcs.forEach(o=>{o.start(t);o.stop(end+0.6);});live.add(srcs[0]);srcs[0].onended=()=>live.delete(srcs[0]);
}
function silence(){for(const s of live){try{s.stop();}catch(e){}}live.clear();}
function reset(n){B.queue=[];silence();B.nextN=n;bassPrev=40;voicePrev=null;}
/* follow mode calls these */
const api={
  GROOVES,grooveOf,load,applyMix,idea:g=>IDEAS[g]||IDEAS.swing,
  get failed(){return failed;},
  enabled:()=>!!(E.state().band&&E.state().band.on!==false),
  async start(){
    B.on=true;B.ready=false;ensureAC();ensureBus();reset(-((follow.ci!=null?follow.ci:E.state().countIn)||0));
    const ok=await load();if(!B.on)return ok;
    B.ready=true;
    // skip bars that went by while the sounds loaded
    const now=follow.clock();const beat=(now-follow.t0)/follow.beatMs;
    while(barStartBeat(B.nextN+1)<=beat)B.nextN++;
    pump();return true;
  },
  stop(){B.on=false;B.ready=false;reset(0);},
  jump(n){reset(n);pump();},
  retempo(){/* queued notes keep their beat positions; the new tempo applies as they are scheduled */},
  pump,
  ready:()=>B.ready,
  // the band's finished sound, also sent to `node` (the recorder, chord-map/record.js), or not any more
  tap(node,on){if(!E.AC())return;ensureBus();try{if(on)out.connect(node);else out.disconnect(node);}catch(e){}},
  loaded:()=>!!(bank.drums&&bank.bass&&bank.piano),
  // one topline note now, for the grid editor
  preview(m){if(!ensureAC())return;ensureBus();const t=E.AC().currentTime+0.02;lead(m,t,0.75,0.5);if(!bank.piano)load();}
};
return api;
};

