/* In All Twelve usage analytics: Google Tag Manager container GTM-55NTR43Q, which sends to Google Analytics 4.
   Plan, events and the Tag Manager setup: docs/ANALYTICS.md. Empty GTM_ID turns it all off. The ID is public.
   Events go to the dataLayer as {event:'song_play', ev:{...parameters}}; ev is cleared before each one so no
   parameter carries over. Page-wide values (site_area, instrument, theme) are pushed once at load.
   Never sent: anything a person types or says (searches, voice words, chart text), emails, names, photos.
   Sent by itself on every page: page views, a ui_click for each button or link (its label, where it sits, and
   which action it runs), and "friction" events that point at GUI traps: rage_click (fast repeat taps on one
   spot), quick_close (a sheet or dialog shut within 4 seconds with nothing done in it), js_error.
   Pages add their own events with ia12.track(name, params); the fretboard map adds sections, songs and voice.
   Not tracked: this browser after it opens any /admin/ page (so Will's own use stays out), browsers sending
   Global Privacy Control or Do Not Track, ?analytics=off (undo with ?analytics=on), and local copies.
   Visitors in the EU, UK and Switzerland get cookieless measurement (consent mode, storage denied). */
(function(){
  'use strict';
  var GTM_ID='GTM-55NTR43Q';
  var OPT='iat-no-analytics';
  var w=window,d=document,q=null;
  try{q=new URLSearchParams(location.search).get('analytics');}catch(e){}
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}return null;}
  if(q==='off'||/^\/admin\//.test(location.pathname))ls(OPT,'1');
  if(q==='on')ls(OPT,null);
  var privacy=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||w.doNotTrack==='1';
  var local=location.protocol==='file:'||/^(localhost|127\.|\[::1\])/.test(location.hostname);
  var on=!!GTM_ID&&!privacy&&!local&&ls(OPT)!=='1';

  function clip(s,n){s=String(s==null?'':s).replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n-1)+'\u2026':s;}
  var api={on:on,track:function(){},set:function(){},clip:clip,describe:null};
  w.ia12=api;
  if(!on)return;

  w.dataLayer=w.dataLayer||[];
  function gtag(){w.dataLayer.push(arguments);}
  w.gtag=gtag;
  /* EEA + UK + CH: no analytics cookies; Google models those visits. Everyone else: normal measurement. */
  gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',
    region:['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IS','IE','IT','LV','LI','LT','LU','MT','NL','NO','PL','PT','RO','SK','SI','ES','SE','GB','CH']});
  gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
  gtag('js',new Date());

  /* every event carries the page's area and instrument, and the theme in use */
  var path=location.pathname;
  var area=path==='/'||path==='/index.html'?'home':/^\/chord-map\//.test(path)?'fretboard_map':clip(path.replace(/^\/|\.php$|\/$/g,'')||'home',40);
  var inst='';
  if(area==='fretboard_map'){var i='';try{i=new URLSearchParams(location.search).get('i')||'';}catch(e){}inst=i==='bass'||i==='piano'?i:'guitar';}
  gtag('set',{allow_google_signals:false,allow_ad_personalization_signals:false});
  w.dataLayer.push({site_area:area,instrument:inst||'(none)',theme:d.documentElement.dataset.theme||'light'});

  w.dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
  var s=d.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtm.js?id='+encodeURIComponent(GTM_ID);
  (d.head||d.documentElement).appendChild(s);

  api.track=function(name,p){var o={};p=p||{};for(var k in p)if(p[k]!==undefined&&p[k]!==null)o[k]=typeof p[k]==='string'?clip(p[k],100):p[k];
    w.dataLayer.push({ev:null});w.dataLayer.push({event:name,ev:o});};
  api.set=function(p){w.dataLayer.push(p);};

  /* ---------- what a control is and where it sits ---------- */
  function labelOf(el){
    var t=el.getAttribute('data-track')||el.getAttribute('aria-label')||el.getAttribute('title')||'';
    if(!t)t=el.textContent||'';
    if(!t&&el.querySelector){var im=el.querySelector('img[alt]');if(im)t=im.alt;}
    return clip(t,50)||'(no label)';
  }
  function placeOf(el){
    var c=el.closest&&el.closest('[role=dialog],dialog,[data-area],section[id],header,nav,footer,main,aside,form[id]');
    if(!c)return 'page';
    return clip(c.getAttribute('data-area')||c.getAttribute('aria-label')||c.id||c.tagName.toLowerCase(),40);
  }
  /* the action a control runs: its first data-* setting (the fretboard map runs every tap through these) */
  function actionOf(el){
    var ds=el.dataset||{};
    for(var k in ds){if(k==='track')continue;var v=String(ds[k]);return v&&v.length<=24&&/^[\w:.#+-]+$/.test(v)?k+':'+v:k;}
    if(el.tagName==='A'){var h=el.getAttribute('href')||'';return h.charAt(0)==='#'?'anchor':'link:'+clip(h.replace(/^https?:\/\/(www\.)?inalltwelve\.com/,''),60);}
    return el.id?'#'+el.id:'';
  }
  api.describe=function(el){return {control:labelOf(el),place:placeOf(el),action:actionOf(el)};};

  /* ---------- ui_click: every button and link ---------- */
  var CTL='button,a[href],[role=button],[role=tab],[role=menuitem],summary,input[type=checkbox],input[type=radio],select,label[for],[data-pos],[data-focus],[data-pfocus]';
  d.addEventListener('click',function(e){
    var el=e.target&&e.target.closest&&e.target.closest(CTL);
    rage(e,el);
    if(!el||el.disabled||el.tagName==='SELECT')return;
    if(el.tagName==='LABEL'||el.tagName==='INPUT'&&el.closest('label'))return;   // the input's own change event counts it
    api.track('ui_click',api.describe(el));
  },true);
  d.addEventListener('change',function(e){
    var el=e.target;if(!el||!el.matches)return;
    if(el.matches('select'))api.track('ui_click',Object.assign(api.describe(el),{value:clip(el.value,30)}));
    else if(el.matches('input[type=checkbox],input[type=radio]'))api.track('ui_click',Object.assign(api.describe(el),{value:el.checked?'on':'off'}));
  },true);

  /* ---------- rage_click: 3+ taps within a second on about the same spot ---------- */
  var taps=[],raged=0;
  function rage(e,el){
    var t=Date.now();taps=taps.filter(function(x){return t-x.t<1000;});taps.push({t:t,x:e.clientX,y:e.clientY});
    var near=taps.filter(function(x){return Math.abs(x.x-e.clientX)<40&&Math.abs(x.y-e.clientY)<40;});
    if(near.length>=3&&t-raged>2000){raged=t;
      var tgt=el||e.target;
      api.track('rage_click',{control:tgt&&tgt.nodeType===1?(el?labelOf(el):clip(tgt.tagName.toLowerCase()+(tgt.id?'#'+tgt.id:'')+(tgt.className&&typeof tgt.className==='string'?'.'+tgt.className.split(' ')[0]:''),50)):'',
        place:tgt&&tgt.nodeType===1?placeOf(tgt):'page',interactive:el?'yes':'no'});}
  }

  /* ---------- quick_close: a sheet or dialog opened and shut again within 4s, with nothing done inside ---------- */
  var openAt=new WeakMap();
  function isOpen(el){return el.tagName==='DIALOG'?el.open:!el.hidden;}
  function watch(el){
    if(openAt.has(el))return;openAt.set(el,isOpen(el)?{t:Date.now(),used:false}:null);
    new MutationObserver(function(){
      var st=openAt.get(el),now=isOpen(el);
      if(now&&!st){openAt.set(el,{t:Date.now(),used:false});api.track('panel_open',{panel:placeOf(el)});}
      else if(!now&&st){openAt.set(el,null);var secs=(Date.now()-st.t)/1000;
        if(secs<4&&!st.used)api.track('quick_close',{panel:placeOf(el),seconds:Math.round(secs*10)/10});}
    }).observe(el,{attributes:true,attributeFilter:['hidden','open']});
  }
  function used(e){var p=e.target&&e.target.closest&&e.target.closest('[role=dialog],dialog');if(!p)return;var st=openAt.get(p);
    if(st&&!(e.type==='click'&&e.target.closest('[aria-label^="Close"],[aria-label^="close"],.close,[value=cancel],[data-close]')))st.used=true;}
  d.addEventListener('click',used,true);d.addEventListener('input',used,true);d.addEventListener('change',used,true);
  function scan(){d.querySelectorAll('[role=dialog],dialog').forEach(watch);}
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',scan);else scan();

  /* ---------- js_error: script errors people hit ---------- */
  var errs=0;
  w.addEventListener('error',function(e){if(errs++>=5||!e.message)return;
    api.track('js_error',{message:clip(e.message,100),where:clip((e.filename||'').replace(/^.*\//,'')+':'+(e.lineno||0),60)});});
})();
