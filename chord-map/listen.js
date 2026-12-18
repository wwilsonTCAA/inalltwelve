/* listen.js: finds where a recording is in a chart by listening (docs/PLAY-ALONG-PLAN.md).
   The page plays a YouTube video in YouTube's own player, which a web page can't hear directly, so this listens
   through the microphone to what the speakers play. Nothing is recorded or sent anywhere: each slice of sound
   becomes a loudness-change number and 12 pitch-class levels, and the sound itself is thrown away.
   From those it finds the beats (tempo + a beat tracker), takes the pitch classes between beats, and slides the
   chart's chords along them (and through all 12 keys) to find which beat of the chart each beat of the recording is.
   Pure analysis lives in LISTEN.* so it can be tested without a browser. */
(function(){
const N=8192;                       // FFT size (about 0.17 s at 48 kHz): fine enough to tell low notes apart
let fftTab=null;
function fftInit(){if(fftTab)return;const c=new Float32Array(N/2),s=new Float32Array(N/2);for(let i=0;i<N/2;i++){c[i]=Math.cos(2*Math.PI*i/N);s[i]=-Math.sin(2*Math.PI*i/N);}
  const rev=new Uint32Array(N);const bits=Math.log2(N);for(let i=0;i<N;i++){let r=0;for(let b=0;b<bits;b++)r|=((i>>b)&1)<<(bits-1-b);rev[i]=r;}
  const win=new Float32Array(N);for(let i=0;i<N;i++)win[i]=0.5-0.5*Math.cos(2*Math.PI*i/N);fftTab={c,s,rev,win};}
function fftMag(x,out){const {c,s,rev,win}=fftTab;const re=new Float32Array(N),im=new Float32Array(N);
  for(let i=0;i<N;i++)re[rev[i]]=x[i]*win[i];
  for(let size=2;size<=N;size<<=1){const h=size>>1,step=N/size;for(let i=0;i<N;i+=size)for(let j=0;j<h;j++){const k=j*step,a=i+j,b=a+h;
    const tr=re[b]*c[k]-im[b]*s[k],ti=re[b]*s[k]+im[b]*c[k];re[b]=re[a]-tr;im[b]=im[a]-ti;re[a]+=tr;im[a]+=ti;}}
  for(let i=0;i<N/2;i++)out[i]=Math.hypot(re[i],im[i]);return out;}

/* Turns a stream of sound into frames {t, flux, rms, chroma[12]}; t is the video time the slice was played at. */
function makeFeatures(sr){
  fftInit();const hop=Math.round(sr/48);       // about 48 frames a second
  const ring=new Float32Array(N),lin=new Float32Array(N);let w=0,filled=0,sinceHop=0,prev=null;const mag=new Float32Array(N/2);
  const binHz=sr/N,lo=Math.ceil(55/binHz),hi=Math.min(N/2-1,Math.floor(2000/binHz)),fluxHi=Math.min(N/2-1,Math.floor(6000/binHz)),bassHi=Math.floor(200/binHz);
  const pcOf=new Int8Array(N/2).fill(-1);for(let i=lo;i<=hi;i++){const m=12*Math.log2(i*binHz/440)+69;const r=Math.round(m);if(Math.abs(m-r)<0.4)pcOf[i]=((r%12)+12)%12;}
  return {hop,sr,push(block,tEnd,out,rate){ // tEnd: video time of the block's newest sample; rate: video playing speed
    rate=rate||1;
    for(let i=0;i<block.length;i++){ring[w]=block[i];w=(w+1)%N;if(filled<N)filled++;sinceHop++;
      if(sinceHop>=hop&&filled>=N){sinceHop=0;
        lin.set(ring.subarray(w),0);lin.set(ring.subarray(0,w),N-w);
        fftMag(lin,mag);let rms=0;for(let j=0;j<N;j+=4)rms+=lin[j]*lin[j];rms=Math.sqrt(rms/(N/4));
        const lg=new Float32Array(fluxHi+1);for(let j=1;j<=fluxHi;j++)lg[j]=Math.log(1+1000*mag[j]);
        let flux=0;if(prev)for(let j=1;j<=fluxHi;j++){const d=lg[j]-prev[j];if(d>0)flux+=d;}prev=lg;
        const ch=new Float32Array(12),bs=new Float32Array(12);for(let j=lo;j<=hi;j++)if(pcOf[j]>=0){const m=Math.sqrt(mag[j]);ch[pcOf[j]]+=m;if(j<=bassHi)bs[pcOf[j]]+=m;}
        // an onset shows up in the flux about this far behind the newest sample (measured on test recordings)
        out.push({t:tEnd-((block.length-1-i)/sr+N*0.18/sr)*rate,flux,rms,chroma:ch,bass:bs});}}
  }};
}
/* the onset curve with its slow trend removed, scaled to unit spread */
function onsetCurve(fr){const n=fr.length,o=new Float32Array(n),w=12;
  for(let i=0;i<n;i++){let s=0,c=0;for(let j=Math.max(0,i-w);j<=Math.min(n-1,i+w);j++){s+=fr[j].flux;c++;}o[i]=Math.max(0,fr[i].flux-s/c);}
  let m=0;for(const v of o)m+=v*v;m=Math.sqrt(m/Math.max(1,n))||1;for(let i=0;i<n;i++)o[i]/=m;return o;}
/* candidate beat periods (in frames), most likely first. A period scores for its own repeat plus its double and
   quadruple (a real beat also repeats every bar), so the beat wins over the half-time feel; a tempo near the
   chart's own BPM (when it has one) is preferred. */
function tempoCands(o,fps,bpm0,sig){const lo=Math.floor(fps*60/320),hi=Math.ceil(fps*60/45),n=o.length,ac=new Float32Array(4*hi+2);
  for(let L=1;L<=Math.min(4*hi+1,n-1);L++){let s=0;for(let i=L;i<n;i++)s+=o[i]*o[i-L];ac[L]=s/(n-L);}
  const at=x=>{const i=Math.floor(x),f=x-i;return i+1<ac.length?ac[i]*(1-f)+ac[i+1]*f:0;};
  const c0=bpm0||115,sg=sig||(bpm0?0.6:1.0),out=[];
  for(let L=lo;L<=hi;L+=0.25){const bpm=60*fps/L;const w=Math.exp(-0.5*Math.pow(Math.log2(bpm/c0)/sg,2));
    out.push({P:L,bpm,s:w*(at(L)+0.5*at(2*L)+0.25*at(4*L))});}
  out.sort((x,y)=>y.s-x.s);const keep=[];for(const c of out){if(keep.length>=3)break;if(!keep.some(k=>Math.abs(k.P-c.P)/c.P<0.06))keep.push(c);}
  return keep.map(c=>c.P);}
/* dynamic-programming beat tracker (after Ellis 2007): beats land on onsets and keep a steady spacing near P */
function beatTrack(o,P,tight){tight=tight||300;const n=o.length,C=new Float32Array(n),from=new Int32Array(n).fill(-1);
  for(let t=0;t<n;t++){let best=0,bi=-1;const a=Math.max(0,Math.round(t-2*P)),b=Math.round(t-P/2);
    for(let u=a;u<=b&&u<t;u++){const l=Math.log((t-u)/P);const v=C[u]-tight*l*l;if(bi<0||v>best){best=v;bi=u;}}
    C[t]=o[t]+(bi>=0?Math.max(0,best):0);from[t]=bi>=0&&best>0?bi:-1;}
  let t=n-1,bt=-1;for(let u=Math.max(0,Math.floor(n-P));u<n;u++)if(bt<0||C[u]>C[bt])bt=u;
  const beats=[];t=bt;while(t>=0){beats.push(t);t=from[t];}beats.reverse();return beats;}
/* pitch-class levels between one beat and the next, each beat scaled to unit length */
function beatBass(fr,beats){const out=[];for(let i=0;i<beats.length-1;i++){const v=new Float32Array(12);
    // the first part of the beat: where the bass note starts
    const e=Math.min(beats[i+1],beats[i]+Math.max(2,Math.round((beats[i+1]-beats[i])*0.6)));
    for(let j=beats[i];j<e;j++)for(let k=0;k<12;k++)v[k]+=fr[j].bass[k];
    let n=Math.hypot(...v);out.push(n>0?v.map(x=>x/n):null);}return out;}
function beatChroma(fr,beats){const out=[];for(let i=0;i<beats.length-1;i++){const v=new Float32Array(12);
    for(let j=beats[i];j<beats[i+1];j++)for(let k=0;k<12;k++)v[k]+=fr[j].chroma[k];
    let mean=0,mx=0;for(let k=0;k<12;k++){mean+=v[k];mx=Math.max(mx,v[k]);}mean/=12;
    if(!mx||mean/mx>0.7){out.push(null);continue;}   // no clear notes (drums only, silence): don't judge chords here
    let n=0;for(let k=0;k<12;k++){v[k]=Math.max(0,v[k]-mean*0.6);n+=v[k]*v[k];}n=Math.sqrt(n);
    out.push(n>0?v.map(x=>x/n):null);}return out;}
/* slide the chart along the beats: k = which beat of the chart the first beat is, tr = how many half steps
   the recording sits above the chart. tpl[b] is a unit 12-vector for chart beat b (null for N.C.). */
function align(bc,tpl,starts,opts){opts=opts||{};const T=tpl.length,trs=opts.trs||[0,1,2,3,4,5,6,7,8,9,10,11],steps=opts.steps||[1];
  // where the chart changes chord, the recording's sound should change too; bars should start on the accented beats
  const nov=bc.map((v,b)=>{const u=bc[b-1];if(!v||!u)return 0;let d=0;for(let q=0;q<12;q++)d+=v[q]*u[q];return 1-d;});
  const chg=tpl.map((m,j)=>{const p=tpl[(j-1+T)%T];return !!m&&m!==p&&!(m&&p&&m.every((v,q)=>Math.abs(v-p[q])<1e-6));});
  const bb=opts.bass||null,roots=opts.roots||null,acc=opts.acc||null,isStart=starts?(j=>starts.has(j)):(()=>false);
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0,novAll=avg(nov),accAll=acc?avg(acc):0;
  // step: heard beats per chart beat (2 = we heard eighth notes); ph: which heard beat is on the chart beat
  const res=[];for(const st of steps)for(let ph=0;ph<st;ph++)for(const tr of trs)for(let k=0;k<T;k++){let s=0,c=0,ns=0,nc=0,as=0,ac=0,rs=0,rc=0;
    for(let b=0;b<bc.length;b++){const on=(b+ph)%st===0,j=(k+Math.floor((b+ph)/st))%T,v=bc[b],m=tpl[j];
      if(on&&b>0&&chg[j]){ns+=nov[b];nc++;}if(on&&acc&&isStart(j)){as+=acc[b];ac++;}if(on&&bb&&roots&&chg[j]&&roots[j]>=0&&bb[b]){rs+=bb[b][(roots[j]+tr)%12];rc++;}
      if(!v||!m)continue;let d=0;for(let q=0;q<12;q++)d+=v[(q+tr)%12]*m[q];s+=d;c++;}
    if(c)res.push({k,tr,st,ph,s:s/c-(tr?0.015:0)+(nc?0.5*(ns/nc-novAll):0)+(ac?0.02*(as/ac-accAll):0)+(rc?0.3*rs/rc:0)-(opts.stPen?opts.stPen[st]||0:0)});}
  res.sort((a,b)=>b.s-a.s);if(!res.length)return null;const best=res[0];
  // the runner-up that would light different chords (same chords a chorus away don't count)
  const chartAt=(r,b)=>tpl[(r.k+Math.floor((b+r.ph)/r.st))%T];
  const same=(r1,r2)=>{for(let b=0;b<bc.length;b++){const x=chartAt(r1,b),y=chartAt(r2,b);if(x!==y&&!(x&&y&&x.every((v,q)=>Math.abs(v-y[q])<1e-6)))return false;}return true;};
  const second=res.find(r=>!(r.tr===best.tr&&r.st===best.st&&same(r,best)));
  return {k:best.k,tr:best.tr,st:best.st,ph:best.ph,score:best.s,margin:second?best.s-second.s:best.s,n:bc.length};}
/* one go at the whole window: find the beat (and the eighth notes when the tempo is fast enough), then slide the
   chart along it. Comparing "the beat" with "half the beat" on the same eighth-note grid keeps the two fair. */
function analyse(fr,tpl,starts,opts){opts=opts||{};if(fr.length<48*8)return null;
  const fps=(fr.length-1)/((fr[fr.length-1].t-fr[0].t)||1);const o=onsetCurve(fr);
  let loud=0;for(const f of fr)loud+=f.rms;loud/=fr.length;if(loud<(opts.quiet||0.002))return {quiet:true};
  const P=tempoCands(o,fps,opts.bpm,opts.bpmSigma)[0];if(!P)return null;
  const fine=60*fps/(P/2)<=340?P/2:P,steps=fine<P?[1,2]:[1,2];
  const beats=beatTrack(o,fine);if(beats.length<10)return null;
  const acc=beats.map(j=>{let m=0;for(let q=Math.max(0,j-2);q<=Math.min(o.length-1,j+2);q++)m=Math.max(m,o[q]);return m;});
  // a mild nudge toward the chart's own tempo when choosing between the beat and half of it
  const b0=opts.bpm||115,wt=opts.bpmSigma?0.3:opts.bpm?0.08:0.04,stPen={1:wt*Math.abs(Math.log2(60*fps/fine/b0)),2:wt*Math.abs(Math.log2(60*fps/(fine*2)/b0))};
  const a=align(beatChroma(fr,beats),tpl,starts,Object.assign({},opts,{steps,stPen,bass:beatBass(fr,beats),acc}));if(!a)return null;
  const times=[],cb=[];for(let b=0;b<beats.length-1;b++)if((b+a.ph)%a.st===0){times.push(fr[beats[b]].t);cb.push(a.k+Math.floor((b+a.ph)/a.st));}
  return Object.assign(a,{beats:times,cb,bpm:60*fps/(fine*a.st)});}
window.LISTEN={makeFeatures,onsetCurve,tempoCands,beatTrack,beatChroma,align,analyse};
})();
