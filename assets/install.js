/* Installable app (docs/FEATURE-ROADMAP.md item 3). Loaded on every page, after analytics.js.
   - Registers /sw.js, which makes the site installable and shows /offline.html when there is no connection.
   - Keeps the browser's install offer (beforeinstallprompt) for our own button instead of letting it pop up.
   - Keeps <meta name="theme-color"> in step with the light or dark theme, so the installed app's title bar matches.
   - Wires the install controls on pages that have them (the fretboard map):
       #installBtn / #installNote: Settings > App. One button, or the steps for browsers that install from a menu.
       #installBar: one dismissible strip at the top of the page from a player's third visit. Never on the first visit,
         never once the app is installed, never again after "Not now".
   Counts a "visit" once per browser session in localStorage (iat-visits); nothing leaves the device except the
   analytics events app_install (offered, accepted, dismissed, installed) and app_launch (opened as the app). */
(function(){
  'use strict';
  var w=window,d=document,offer=null,subs=[];
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;}
  function track(n,p){try{if(w.ia12&&w.ia12.on)w.ia12.track(n,p||{});}catch(e){}}
  var ua=navigator.userAgent||'';
  var ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var macSafari=!ios&&/Macintosh/.test(ua)&&/Safari\//.test(ua)&&!/Chrome|Chromium|Edg\/|Firefox|OPR\//.test(ua);
  function standalone(){try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;}catch(e){return false;}}

  /* what this device can do right now */
  function state(){
    if(standalone())return 'app';            // running as the installed app
    if(offer)return 'ready';                 // Chrome, Edge, Samsung Internet, Android: one tap
    if(ls('iat-installed')==='1')return 'installed';
    if(ios)return 'ios';                     // Share > Add to Home Screen (Safari, and Chrome on iOS 16.4+)
    if(macSafari)return 'mac';               // File > Add to Dock (Safari 17+)
    return 'menu';                           // other browsers: their menu, or not at all (Firefox on computers)
  }
  function changed(){subs.forEach(function(f){try{f(state());}catch(e){}});}

  /* service worker: https only (and localhost for testing) */
  if('serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.)/.test(location.hostname))){
    w.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){});});
  }
  w.addEventListener('beforeinstallprompt',function(e){e.preventDefault();offer=e;changed();});
  w.addEventListener('appinstalled',function(){offer=null;ls('iat-installed','1');track('app_install',{step:'installed'});changed();});

  /* visits: one per browser session */
  var visits=+(ls('iat-visits')||0);
  try{if(!sessionStorage.getItem('iat-visit')){sessionStorage.setItem('iat-visit','1');visits++;ls('iat-visits',String(visits));}}catch(e){}
  if(standalone()){ls('iat-installed','1');try{if(!sessionStorage.getItem('iat-launch')){sessionStorage.setItem('iat-launch','1');track('app_launch',{});}}catch(e){}}

  function install(where){
    if(!offer)return Promise.resolve(state());
    var o=offer;offer=null;track('app_install',{step:'offered',where:where||''});
    return o.prompt().then(function(){return o.userChoice;}).then(function(c){
      var ok=c&&c.outcome==='accepted';track('app_install',{step:ok?'accepted':'dismissed',where:where||''});
      if(ok)ls('iat-installed','1');changed();return state();
    },function(){changed();return state();});
  }
  w.ia12Install={state:state,install:install,visits:function(){return visits;},on:function(f){subs.push(f);f(state());}};

  /* theme-color follows the page background in both themes */
  function tint(){var m=d.querySelector('meta[name="theme-color"]');
    if(!m){m=d.createElement('meta');m.name='theme-color';(d.head||d.documentElement).appendChild(m);}
    var bg='';try{bg=getComputedStyle(d.documentElement).getPropertyValue('--bg').trim();}catch(e){}
    m.content=bg||(d.documentElement.dataset.theme==='dark'?'#1D1D1F':'#F5F5F7');}
  tint();d.addEventListener('iat-theme',tint);d.addEventListener('DOMContentLoaded',tint);
  try{new MutationObserver(tint).observe(d.documentElement,{attributes:true,attributeFilter:['data-theme']});}catch(e){}

  /* the steps for browsers that install from a menu instead of a button */
  var HOW={
    ios:'On iPhone or iPad: tap Share, then Add to Home Screen.',
    mac:'In Safari: choose File, then Add to Dock.',
    menu:'Open your browser\u2019s menu and choose Install app or Add to Home Screen. On a computer, Chrome, Edge and Safari can install it.'
  };
  var NOTE={
    app:'You\u2019re using the app. It opens full screen from your home screen or app list.',
    installed:'Installed on this device. Open it from your home screen or app list.',
    ready:'Gives In All Twelve its own icon on your home screen or computer. It opens full screen, like any app.'
  };

  function wire(){
    var btn=d.getElementById('installBtn'),note=d.getElementById('installNote'),bar=d.getElementById('installBar');
    if(btn&&note){
      btn.addEventListener('click',function(){install('settings');});
      w.ia12Install.on(function(s){btn.hidden=s!=='ready';note.textContent=NOTE[s]||HOW[s]||'';});
    }
    if(bar){
      var text=bar.querySelector('[data-install-text]'),yes=bar.querySelector('[data-install-yes]'),no=bar.querySelector('[data-install-no]');
      var show=function(s){
        var want=visits>=3&&ls('iat-install-bar')!=='no'&&(s==='ready'||s==='ios'||s==='mac');
        bar.hidden=!want;if(!want)return;
        text.textContent=s==='ready'?'Install In All Twelve as an app. It gets its own icon and opens full screen.':'Install In All Twelve as an app. '+HOW[s];
        yes.hidden=s!=='ready';no.textContent=s==='ready'?'Not now':'Got it';
      };
      yes.addEventListener('click',function(){install('banner').then(function(s){if(s==='installed'||s==='app'){ls('iat-install-bar','no');bar.hidden=true;}});});
      no.addEventListener('click',function(){ls('iat-install-bar','no');bar.hidden=true;track('app_install',{step:'banner_closed'});});
      w.ia12Install.on(show);
    }
  }
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',wire);else wire();
})();
