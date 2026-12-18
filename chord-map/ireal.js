/* In All Twelve: iReal Pro import.
   Reads irealb:// and irealbook:// links (one song or a playlist) and iReal Pro HTML exports,
   and turns each song into the chord map's song model: chords stored as numerals in the song's key,
   bars holding one or more chords with lengths in beats, and a playback order with repeats,
   endings, D.C./D.S. and codas written out.
   The link format is the one documented by open-source readers such as ireal-reader (MIT) and
   Data::iRealPro; this file is our own code. iReal Pro is a trademark of its owner;
   In All Twelve is not affiliated with it. */
(function(root){
'use strict';

/* ---------- 1. links -> raw songs ---------- */
function findLinks(text){
  const out=[];const re=/irealb(?:ook)?:\/\/[^\s"'<>]+/g;let m;
  while((m=re.exec(String(text||''))))out.push(m[0]);
  return out;
}
function unscramble(s){
  // Every full 50-character block (except a short tail of 2 or fewer extra characters) is mirrored in two ranges.
  let r='';
  while(s.length>51){const p=s.slice(0,50);s=s.slice(50);r+=o50(p);}
  return r+s;
}
function o50(s){
  const n=s.split('');
  for(let i=0;i<5;i++){n[49-i]=s[i];n[i]=s[49-i];}
  for(let i=10;i<24;i++){n[49-i]=s[i];n[i]=s[49-i];}
  return n.join('');
}
function safeDecode(s){try{return decodeURIComponent(s);}catch(e){try{return decodeURIComponent(s.replace(/%(?![0-9a-f]{2})/gi,'%25'));}catch(e2){return s;}}}
/* One link -> {name, songs:[{title,composer,style,key,transpose,comp,bpm,repeats,chart}]} */
function parseLink(link){
  const isNew=/^irealb:\/\//.test(link);
  const body=safeDecode(link.replace(/^irealb(?:ook)?:\/\//,''));
  const parts=body.split('===');
  let name=null;
  if(parts.length>1&&!parts[parts.length-1].includes('='))name=parts.pop();
  const songs=[];
  for(const p of parts){
    const f=p.split('=');
    if(isNew){
      // title=composer=(unused)=style=key=transpose=chart=comp style=bpm=repeats
      const i=f.findIndex(x=>x.startsWith('1r34LbKcu7'));if(i<0)continue;
      songs.push({title:f[0]||'Untitled',composer:f[1]||'',style:f[3]||'',key:f[4]||'C',transpose:f[5]||'',
        chart:unscramble(f[i].slice(10)),comp:f[i+1]||'',bpm:+f[i+2]||0,repeats:+f[i+3]||0});
    }else{
      // irealbook://title=composer=style=key=n=chart
      if(f.length<6)continue;
      songs.push({title:f[0]||'Untitled',composer:f[1]||'',style:f[2]||'',key:f[3]||'C',transpose:'',chart:f[5],comp:'',bpm:0,repeats:0});
    }
  }
  return {name,songs};
}

/* ---------- 2. chart text -> bars ---------- */
const CHORD_RE=/^([A-G][b#]?|W)((?:sus|alt|add|[-+^ho0-9b#])*)(?:\/([A-G][b#]?))?/;
function tokenize(chart){
  let s=chart.replace(/XyQ/g,'   ').replace(/LZ/g,' |').replace(/Kcl/g,'| x').replace(/Y+/g,'').replace(/\|\|+/g,'|');
  const toks=[];let i=0;
  while(i<s.length){
    const c=s[i];
    if(c==='<'){const j=s.indexOf('>',i);const t=s.slice(i+1,j<0?s.length:j).replace(/^\*\d\d/,'').trim();toks.push({k:'text',v:t});i=j<0?s.length:j+1;continue;}
    if(c==='*'){if(/[ABCDVi]/.test(s[i+1]||''))toks.push({k:'mark',v:s[i+1]});i+=2;continue;}
    if(c==='T'&&/^T\d\d/.test(s.slice(i))){const d=s.slice(i+1,i+3);toks.push({k:'time',v:d==='12'?[12,8]:[+d[0],+d[1]]});i+=3;continue;}
    if(c==='N'&&/^N\d/.test(s.slice(i))){toks.push({k:'ending',v:+s[i+1]||1});i+=2;continue;}
    if('{[|]}Z'.includes(c)){toks.push({k:'bar',v:c});i++;continue;}
    if(c==='('){const j=s.indexOf(')',i);i=j<0?s.length:j+1;continue;}   // alternate chord: shown small in iReal, not played
    if(c==='S'){toks.push({k:'segno'});i++;continue;}
    if(c==='Q'){toks.push({k:'coda'});i++;continue;}
    if(c==='f'){toks.push({k:'fermata'});i++;continue;}
    if(c==='U'){toks.push({k:'end'});i++;continue;}
    if(c==='x'){toks.push({k:'rep1'});i++;continue;}
    if(c==='r'){toks.push({k:'rep2'});i++;continue;}
    if(c==='n'){toks.push({k:'nc'});i++;continue;}
    if(c==='p'){toks.push({k:'slash'});i++;continue;}
    const m=CHORD_RE.exec(s.slice(i));
    if(m&&m[0]){
      let q=m[2]||'',bass=m[3]||null;i+=m[0].length;
      // a custom quality written between asterisks, as in C*m*
      const cq=/^\*([^*<>|]{0,12})\*/.exec(s.slice(i));
      if(cq){q+=cq[1].replace(/^maj/i,'^').replace(/^min|^mi|^m(?!aj)/,'-').replace(/^dim/,'o').replace(/^\u00f8/,'h');i+=cq[0].length;}
      toks.push({k:'chord',root:m[1],q,bass});continue;}
    i++; // spaces, commas, s/l (small/large), stray characters
  }
  return toks;
}
/* Split a bar's beats among its slots the way iReal's grid does: 1 -> whole bar, 2 -> halves, 3 in 4 -> 2+1+1 */
function splitBeats(n,beats){
  if(n<=1)return [beats];
  if(n>beats)return Array(n).fill(beats/n);   // more chords than beats: share them evenly
  if(beats%n===0)return Array(n).fill(beats/n);
  if(n===3&&beats===4)return [2,1,1];
  const out=Array(n).fill(Math.floor(beats/n));let r=beats-out.reduce((a,b)=>a+b,0);for(let i=0;r>0;i++,r--)out[i%n]++;
  return out.filter(b=>b>0);
}
function chartToBars(chart){
  const toks=tokenize(chart);
  const bars=[];let time=[4,4];let cur=null;let mark=null;let pendingR=null;let lastChord=null;let inBar=false;
  const blank=b=>!b.slots.length&&!b.rep;
  const open=()=>{if(!cur)cur={slots:[],time:time.slice(),mark:null,repStart:false,repEnd:false,ending:0,segno:false,coda:false,fermata:false,text:[],end:false,final:false,rep:0};return cur;};
  // push the bar in progress. An empty bar between two plain bar lines is a real bar; empty space around ] [ { } and marks is not.
  const close=keepEmpty=>{
    if(!cur)return;
    if(blank(cur)&&!keepEmpty){
      // carry its markings to the next bar instead of losing them
      const c=cur;cur=null;const n=open();['mark','repStart','ending','segno','coda','fermata'].forEach(k=>{if(c[k])n[k]=c[k];});n.text=c.text;
      if(!(n.mark||n.repStart||n.ending||n.segno||n.coda||n.text.length))cur=null;
      return;
    }
    bars.push(cur);cur=null;
  };
  for(const t of toks){
    switch(t.k){
      case 'mark':if(cur&&!blank(cur))close();mark=t.v;open().mark=mark;break;
      case 'time':time=t.v;open().time=time.slice();break;
      case 'ending':open().ending=t.v;break;
      case 'segno':open().segno=true;break;
      case 'coda':open().coda=true;break;
      case 'fermata':open().fermata=true;break;
      case 'end':open().end=true;break;
      case 'text':open().text.push(t.v);break;
      case 'rep1':open().rep=1;break;
      case 'rep2':open().rep=2;break;
      case 'nc':open().slots.push({nc:true});break;
      case 'slash':open().slots.push({slash:true});break;
      case 'chord':{const ch={root:t.root,q:t.q,bass:t.bass};if(t.root==='W'&&lastChord){ch.root=lastChord.root;ch.q=lastChord.q;}open().slots.push(ch);lastChord=ch;break;}
      case 'bar':
        // the bar after an r (repeat two bars) is written empty; keep it even when a ] } or Z closes it
        if('}]Z'.includes(t.v)&&inBar&&(!cur||blank(cur))&&bars.length&&bars[bars.length-1].rep===2){open();close(true);}
        if(t.v==='{'){if(cur&&!blank(cur))close();open().repStart=true;inBar=true;}
        else if(t.v==='['){if(cur&&!blank(cur))close();open();inBar=true;}
        else if(t.v==='|'){if(cur&&!blank(cur))close();else if(inBar){open();close(true);}inBar=true;}
        else if(t.v==='}'){if(cur&&!blank(cur)){cur.repEnd=true;close();}else{if(cur&&cur.ending&&bars.length)bars[bars.length-1].ending=bars[bars.length-1].ending||0;cur=null;if(bars.length)bars[bars.length-1].repEnd=true;}inBar=false;}
        else if(t.v===']'){if(cur&&!blank(cur))close();else cur=null;inBar=false;}
        else if(t.v==='Z'){if(cur&&!blank(cur)){cur.final=true;close();}else{cur=null;if(bars.length)bars[bars.length-1].final=true;}inBar=false;}
        break;
    }
  }
  close();
  // Resolve repeats, empty bars and beat lengths.
  const out=[];
  for(let i=0;i<bars.length;i++){
    const b=bars[i];const beats=b.time[0];
    let slots=null;
    if(b.rep===1&&out.length)slots=out[out.length-1].slots.map(x=>({...x}));
    else if(b.rep===2&&out.length>=2){slots=out[out.length-2].slots.map(x=>({...x}));pendingR=out[out.length-1].slots.map(x=>({...x}));}
    else if(!b.slots.length&&pendingR){slots=pendingR;pendingR=null;}
    else if(b.slots.length){
      pendingR=null;
      // slashes extend the chord before them
      const raw=b.slots;const lens=splitBeats(raw.length,beats);slots=[];
      raw.forEach((s,k)=>{if(s.slash&&slots.length)slots[slots.length-1].beats+=lens[k];else if(s.slash){/* leading slash: continue previous bar's chord */const prev=out.length?out[out.length-1].slots.slice(-1)[0]:null;slots.push(prev?{...prev,beats:lens[k]}:{nc:true,beats:lens[k]});}else slots.push({...s,beats:lens[k]});});
    }else{
      // empty bar: the previous chord rings on
      const prev=out.length?out[out.length-1].slots.slice(-1)[0]:null;slots=prev?[{...prev}]:[{nc:true}];
    }
    // normalise lengths to this bar's beats
    const tot=slots.reduce((a,s)=>a+(s.beats||0),0);
    if(tot!==beats){if(slots.length===1)slots[0].beats=beats;else{const l=splitBeats(slots.length,beats);slots.forEach((s,k)=>s.beats=l[k]);}}
    out.push({...b,slots,beats,shown:b.rep?'%':null});
  }
  return out;
}

/* ---------- 3. playback order ---------- */
function unroll(bars){
  const n=bars.length;if(!n)return [];
  // which repeat each ending belongs to, and its last ending number
  const grp=new Array(n).fill(-1),gmax={};let lastStart=0;
  bars.forEach((b,i)=>{if(b.repStart)lastStart=i;if(b.ending){grp[i]=lastStart;gmax[lastStart]=Math.max(gmax[lastStart]||0,b.ending);}});
  // an ending lasts until the repeat closes (ending 1) or the section/double bar ends (later endings)
  let e=0,eg=-1;
  bars.forEach((b,i)=>{
    if(b.ending){e=b.ending;eg=grp[i];}
    else if(e&&(b.repStart||b.mark))e=0;
    if(e&&!b.ending){b.endingIn=e;grp[i]=eg;}else if(b.ending)b.endingIn=b.ending;
    if(b.repEnd&&e===1)e=0;
  });
  const texts=b=>b.text.join(' ').toLowerCase();
  const segnoAt=bars.findIndex(b=>b.segno);
  const codaMarks=bars.map((b,i)=>b.coda?i:-1).filter(i=>i>=0);
  const order=[];let i=0,pass=1,repStart=0,jumped=false,jumpMode=null,noRep=false,guard=0;
  const repTimes=b=>{const m=/(\d+)\s*x/.exec(texts(b));return m?+m[1]:2;};
  while(i<n&&guard++<4000){
    const b=bars[i];
    if(b.repStart&&!(order.length&&order[order.length-1].back===i)){repStart=i;pass=1;}
    const ei=b.endingIn||0;
    if(ei){
      if(noRep){if(ei!==gmax[grp[i]]){i++;continue;}}
      else if(ei!==pass&&!(ei===gmax[grp[i]]&&pass>ei)){i++;continue;}
    }
    order.push({i});
    const t=texts(b);
    // To coda: after the D.C./D.S. jump, the first coda sign sends you to the second
    if(jumped&&jumpMode==='coda'&&b.coda&&codaMarks.length>1&&i===codaMarks[0]){i=codaMarks[1];continue;}
    if(jumped&&jumpMode==='fine'&&/fine/.test(t)&&!/d\.?\s*[cs]\./.test(t))break;
    if(b.repEnd&&!noRep){const times=repTimes(b);if(pass<times){pass++;order[order.length-1].back=repStart;i=repStart;continue;}}
    const dc=/d\.?\s*c\./.test(t),ds=/d\.?\s*s\./.test(t);
    if((dc||ds)&&!jumped){jumped=true;jumpMode=/coda/.test(t)?'coda':/fine/.test(t)?'fine':'end';noRep=true;pass=99;i=ds&&segnoAt>=0?segnoAt:0;continue;}
    if(b.end&&jumped)break;
    i++;
  }
  // If a coda sign sits on a bar after the D.C. with no D.C. in the chart, skip the coda section on the first time through
  return order.map(o=>o.i);
}

/* ---------- 4. chord symbols -> chord map numerals ---------- */
/* iReal quality text -> [q, color id] in the chord map's COLORS table */
function quality(qs){
  const q=qs.replace(/\s/g,'');
  if(q===''||q==='5'||q==='2'&&false)return ['maj','maj'];
  if(/^\^7?#5|^\+\^7|^\^7\+/.test(q))return ['aug','maj7s5'];
  if(/^\^/.test(q)){if(/#11/.test(q))return ['maj','maj7s11'];if(/^\^(9|13)/.test(q))return ['maj','maj9'];return ['maj','maj7'];}
  if(/^-\^/.test(q))return ['min','mM7'];
  if(/^-/.test(q)){
    if(/^-7b9/.test(q))return ['min','m7b9'];
    if(/^-(11)/.test(q))return ['min','m11'];
    if(/^-(9)/.test(q))return ['min','m9'];
    if(/^-(6|69)/.test(q))return ['min','m6'];
    if(/^-add9/.test(q))return ['min','madd9'];
    if(/^-7b5/.test(q))return ['dim','m7b5'];
    if(/^-7/.test(q))return ['min','m7'];
    return ['min','min'];
  }
  if(/^h/.test(q))return ['dim','m7b5'];
  if(/^o7/.test(q))return ['dim','dim7'];
  if(/^o/.test(q))return ['dim','dim'];
  if(/^\+7|^7#5|^9#5|^7\+/.test(q))return ['aug','aug7'];
  if(/^\+/.test(q))return ['aug','aug'];
  if(/sus/.test(q))return /^(7|9|11|13)/.test(q)?['dom','7sus4']:/^sus2/.test(q)?['maj','sus2']:['maj','sus4'];
  if(/^(6|69)/.test(q))return /^69/.test(q)?['maj','69']:['maj','6'];
  if(/^add9|^2$/.test(q))return ['maj','add9'];
  if(/^(7|9|11|13)/.test(q)){
    if(/alt|#9/.test(q))return ['dom','7s9'];
    if(/b9/.test(q))return ['dom','7b9'];
    if(/b13/.test(q))return ['dom','7b13'];
    if(/^13/.test(q))return ['dom','13'];
    if(/^(9|11)/.test(q))return ['dom','9'];
    return ['dom','7'];
  }
  return ['maj','maj'];
}
const STYLE_MAP=[
  [/bossa|samba|latin|salsa|cha|bolero|mambo|rhumba|merengue|calypso|baiao|partido|cumbia|son\b|afro|bossa nova/i,'bossa'],
  [/ballad|slow/i,'ballad'],
  [/waltz|jazz 3|3\/4/i,'waltz'],
  [/reggae|ska|rocksteady|dub\b|dancehall/i,'reggae'],
  [/funk|hip ?hop|r&b|soul|disco|smooth|motown|rap|groove/i,'funk'],
  [/even 8|straight|rock|pop|country|bluegrass|folk|ecm|8 beat|cajun|ballad pop|new orleans 2/i,'even8'],
  [/two|2 feel|swing two|two-beat/i,'swing2'],
  [/swing|bop|jazz|gypsy|shuffle|blues|up tempo|medium|dixie|manouche|second line/i,'swing']
];
function grooveFor(style,comp,time){
  const s=(comp||'')+' '+(style||'');
  if(time&&time[0]===3)return 'waltz';
  for(const [re,g] of STYLE_MAP)if(re.test(s))return g;
  return 'swing';
}
const DEFAULT_BPM={swing:160,swing2:140,ballad:66,bossa:140,even8:110,funk:100,waltz:150,reggae:76};

/* Build a chord map song. Needs the app's pcOf, MAJ, LETTERS and KEYS (globals in the page). */
function toSong(raw,link,env){
  const {pcOf,MAJ,LETTERS,KEYS}=env;
  const minor=/-$/.test(raw.key);
  const mode=minor?'minor':'major';
  let kname=raw.key.replace(/-$/,'');if(!/^[A-G][b#]?$/.test(kname))kname='C';
  const keyList=KEYS[mode];
  const key=keyList.includes(kname)?kname:keyList.find(k=>pcOf(k)===pcOf(kname))||'C';
  const tonic=pcOf(key);
  const bars=chartToBars(raw.chart);
  if(!bars.length)throw new Error('empty');
  const chords=[];const idx=new Map();
  const chordIndex=sl=>{
    if(sl.nc)return -1;
    let r=sl.root;if(!/^[A-G]/.test(r))return -1;
    const deg=(LETTERS.indexOf(r[0])-LETTERS.indexOf(key[0])+7)%7;
    let acc=((pcOf(r)-tonic-MAJ[deg])%12+12)%12;if(acc>6)acc-=12;
    const [q,color]=quality(sl.q);
    const k=[deg,acc,q,color].join('|');
    if(!idx.has(k)){idx.set(k,chords.length);chords.push({deg,acc,q,color,sym:r+sl.q+(sl.bass?'/'+sl.bass:'')});}
    return idx.get(k);
  };
  // first chord of the song, used for N.C. at the very start
  let firstCi=0;
  const cells=bars.map(b=>({b,cs:b.slots.map(sl=>[chordIndex(sl),sl.beats])}));
  for(const c of cells){const f=c.cs.find(x=>x[0]>=0);if(f){firstCi=f[0];break;}}
  if(!chords.length)throw new Error('no chords');
  // N.C. keeps the last chord on the neck but tells the band to rest
  let last=firstCi;
  cells.forEach(c=>{c.cs=c.cs.map(([ci,bt])=>{if(ci<0)return [last,bt,1];last=ci;return [ci,bt];});});
  // sections: split at rehearsal marks
  const sections=[];let sec=null;let n=0;
  cells.forEach((c,i)=>{
    if(!sec||c.b.mark){sec={id:'s'+sections.length,mark:c.b.mark?(c.b.mark==='i'?'Intro':c.b.mark==='V'?'Verse':c.b.mark):'',label:'',start:n+1,bars:[],meta:[]};sections.push(sec);}
    sec.bars.push(c.cs.length===1&&!c.cs[0][2]&&c.b.beats===4?c.cs[0][0]:{c:c.cs,beats:c.b.beats});
    const meta=[];
    if(c.b.repStart)meta.push('{');if(c.b.ending)meta.push(c.b.ending+'.');if(c.b.segno)meta.push('𝄋');if(c.b.coda)meta.push('𝄌');
    if(c.b.text.length)meta.push(c.b.text.join(' '));if(c.b.repEnd)meta.push('}');if(c.b.fermata)meta.push('𝄐');
    sec.meta.push(meta.join(' '));c.sec=sec.id;c.b2=sec.bars.length-1;n++;
  });
  sections.forEach(s=>{const end=s.start+s.bars.length-1;s.label=`Bars ${s.start}\u2013${end}`;});
  const order=unroll(bars).map(i=>({sec:cells[i].sec,b:cells[i].b2}));
  const time=bars[0].time;
  const groove=grooveFor(raw.style,raw.comp,time);
  const id='u'+hash(raw.title+'|'+raw.chart);
  return {id,v:1,user:true,title:raw.title,composer:flipName(raw.composer),key,mode,style:raw.style||'',
    groove,bpm:raw.bpm||DEFAULT_BPM[groove]||120,time,
    note:'Imported from iReal Pro. Changes only, no melody.',
    chords,sections,order,
    forms:[{id:'full',name:'Full chart',sections:sections.map(s=>s.id),order:true}],
    ireal:[{label:'Open in iReal Pro',url:link}]};
}
function flipName(c){const p=String(c||'').trim().split(/\s+/);return p.length===2?p[1]+' '+p[0]:String(c||'');}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}

/* Everything in a pasted text or file -> {songs, errors, playlist} */
function importText(text,env){
  const links=findLinks(text);const songs=[];const errors=[];let playlist=null;
  for(const l of links){
    let p;try{p=parseLink(l);}catch(e){errors.push('A link could not be read.');continue;}
    if(p.name)playlist=p.name;
    for(const r of p.songs){try{songs.push(toSong(r,'irealb://'+encodeURIComponent([r.title,r.composer,'',r.style,r.key,r.transpose,'1r34LbKcu7'+unscramble(r.chart),r.comp,r.bpm||0,r.repeats||0].join('=')),env));}catch(e){errors.push(`\u201c${r.title}\u201d could not be read.`);}}
  }
  return {songs,errors,playlist,found:links.length};
}

const api={findLinks,unscramble,parseLink,tokenize,chartToBars,unroll,quality,grooveFor,toSong,importText,DEFAULT_BPM};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.IREAL=api;
})(typeof window!=='undefined'?window:globalThis);
