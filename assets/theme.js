/* Light/dark switch. Light is the default; the device setting is ignored (Will, Dec 18).
   The choice is saved in a first-party cookie, iat_theme (one year, whole site), so it persists between visits;
   it is shared with the fretboard map's Settings > Theme. An older localStorage choice is carried over once.
   Any element with data-theme-toggle becomes a switch; its label goes in a child .t if it has one. */
(function(){
  var d=document.documentElement;
  function saved(){
    var m=document.cookie.match(/(?:^|;\s*)iat_theme=(light|dark)/);if(m)return m[1];
    try{var t=localStorage.getItem('iat-theme');if(t==='light'||t==='dark'){store(t);localStorage.removeItem('iat-theme');return t;}}catch(e){}
    return null;}
  function store(t){document.cookie='iat_theme='+t+'; Max-Age=31536000; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');}
  function apply(t){if(t==='dark')d.dataset.theme='dark';else d.dataset.theme='light';}
  function now(){return d.dataset.theme==='dark'?'dark':'light';}
  function relabel(){
    document.querySelectorAll('[data-theme-toggle]').forEach(function(b){
      var other=now()==='dark'?'light':'dark',t=b.querySelector('.t')||b;
      t.textContent=other==='light'?'Light mode':'Dark mode';
      b.setAttribute('aria-label','Switch to '+other+' mode');b.title='Switch to '+other+' mode';
    });
  }
  apply(saved());
  window.iatSetTheme=function(t){t=t==='dark'?'dark':'light';store(t);apply(t);relabel();};
  document.addEventListener('DOMContentLoaded',function(){
    relabel();
    document.querySelectorAll('[data-theme-toggle]').forEach(function(b){
      b.addEventListener('click',function(){window.iatSetTheme(now()==='dark'?'light':'dark');document.dispatchEvent(new Event('iat-theme'));});
    });
  });
})();
