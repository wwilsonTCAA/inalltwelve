/* The account menu at the top right of every page: your picture (or initials), your name and which account you are
   using (Admin, Teacher or Student), with Account settings, Billing, your teacher or student pages, Admin and Log out.
   Admins also switch here between themselves, the test teacher and the test student (view-as.php, "Work as").
   It fills every element with data-account-menu. PHP pages hand it window.IA12_ME (menu_info() in app/bootstrap.php);
   the static homepage and the fretboard map ask /api/me.php. Logged out, a slot marked data-account-menu="login"
   shows a Log in link; other slots keep whatever they already hold. Text is only ever set with textContent. */
(function(){
  var CSS='[data-account-menu]{position:relative;display:inline-flex;align-items:center}'
  +'.am-btn{appearance:none;display:inline-flex;align-items:center;gap:8px;border:1px solid transparent;background:none;color:var(--ink);font:600 14px var(--f-body);cursor:pointer;padding:3px 4px 3px 3px;border-radius:999px;min-height:40px}'
  +'.am-btn:hover,.am-btn[aria-expanded="true"]{background:var(--surface-2)}'
  +'.am-btn:focus-visible{outline:2px solid var(--link);outline-offset:2px}'
  +'.am-av{width:32px;height:32px;flex:none;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:var(--accent);color:var(--on-accent);font:700 13px/1 var(--f-display);letter-spacing:-.02em}'
  +'.am-av img{width:100%;height:100%;object-fit:cover;display:block}'
  +'.am-av.big{width:44px;height:44px;font-size:16px}'
  +'.am-btn.acting .am-av{box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--second)}'
  +'.am-role{font:700 12px/1 var(--f-body);color:var(--ink-soft);border:1px solid var(--line);border-radius:999px;padding:5px 9px;white-space:nowrap}'
  +'.am-btn.acting .am-role{color:#fff;background:var(--second);border-color:var(--second)}'
  +'.am-caret{width:10px;height:10px;color:var(--muted);margin-right:4px}'
  +'@media (max-width:600px){.am-role,.am-caret{display:none}}'
  +'.am-panel{position:absolute;right:0;top:calc(100% + 8px);z-index:1000;width:min(320px,calc(100vw - 16px));background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:var(--radius-card,14px);box-shadow:0 12px 32px rgba(0,0,0,.18);padding:8px;font:500 15px/1.35 var(--f-body);text-align:left}'
  +'.am-panel[hidden]{display:none}'
  +'.am-head{display:flex;gap:12px;align-items:center;padding:8px 8px 12px}'
  +'.am-who{min-width:0;display:grid;gap:2px}'
  +'.am-name{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
  +'.am-mail{font-size:13px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
  +'.am-sec{border-top:1px solid var(--line);padding:10px 8px}'
  +'.am-lbl{font-size:12px;font-weight:700;color:var(--muted);margin:0 0 8px}'
  +'.am-seg{display:flex;gap:4px;margin:0}'
  +'.am-seg button{flex:1;appearance:none;border:1px solid var(--line);background:none;color:var(--ink);border-radius:8px;padding:7px 4px;font:600 13px var(--f-body);cursor:pointer}'
  +'.am-seg button[aria-pressed="true"]{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}'
  +'.am-note{font-size:13px;color:var(--muted);margin:8px 0 0}'
  +'.am-list{list-style:none;margin:0;padding:6px 0 0;border-top:1px solid var(--line)}'
  +'.am-panel .am-list a,.am-panel .am-list button{display:flex!important;flex-direction:column;align-items:flex-start;gap:1px;width:100%;appearance:none;border:0;background:none;text-align:left;text-decoration:none;color:var(--ink);font:600 15px var(--f-body);padding:9px 8px;border-radius:8px;cursor:pointer}'
  +'.am-panel .am-list a:hover,.am-panel .am-list button:hover,.am-panel .am-list a:focus-visible,.am-panel .am-list button:focus-visible{background:var(--surface-2);outline:none}'
  +'.am-sub{font-size:13px;font-weight:500;color:var(--muted)}'
  +'.am-list form{margin:0}'
  +'.am-login{text-decoration:none;color:var(--ink-soft);font:600 14px var(--f-body);padding:8px 10px;border-radius:8px}'
  +'.am-login:hover{background:var(--surface-2);color:var(--ink)}';

  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function avatar(m,big){
    var a=el('span','am-av'+(big?' big':''));a.setAttribute('aria-hidden','true');
    if(m.avatar){var i=el('img');i.src=m.avatar;i.alt='';i.onerror=function(){a.textContent=m.initials||'?';};a.appendChild(i);}
    else a.textContent=m.initials||'?';
    return a;
  }
  function postForm(action,fields,label,cls){
    var f=el('form');f.method='post';f.action=action;
    var all=Object.assign({csrf:ME.csrf},fields);
    Object.keys(all).forEach(function(k){var h=el('input');h.type='hidden';h.name=k;h.value=all[k];f.appendChild(h);});
    if(label){var b=el('button',cls||'',null);b.type='submit';if(typeof label==='string')b.textContent=label;else b.appendChild(label);f.appendChild(b);}
    return f;
  }
  function item(href,title,sub){
    var li=el('li'),a=el('a');a.href=href;a.appendChild(el('span','',title));if(sub)a.appendChild(el('span','am-sub',sub));li.appendChild(a);return li;
  }
  // which account is in use, in words: "Admin", or "Teacher (test)" while an admin works as the test teacher
  function usingLabel(m){
    if(m.acting==='teacher')return 'Teacher (test)';
    if(m.acting==='student')return 'Student (test)';
    if(m.acting==='view')return 'Viewing as '+m.using_role.toLowerCase();
    return m.role;
  }

  var ME=null,open=null;
  function close(){if(!open)return;open.panel.hidden=true;open.btn.setAttribute('aria-expanded','false');open=null;}
  function build(slot,m){
    slot.textContent='';
    var acting=m.acting&&m.acting!=='me';
    var btn=el('button','am-btn'+(acting?' acting':''));btn.type='button';btn.setAttribute('aria-haspopup','true');btn.setAttribute('aria-expanded','false');
    btn.setAttribute('aria-label','Account: '+m.name+', using the site as '+usingLabel(m));btn.title=m.name+' · '+usingLabel(m);
    btn.appendChild(avatar(m));btn.appendChild(el('span','am-role',usingLabel(m)));
    var car=document.createElementNS('http://www.w3.org/2000/svg','svg');car.setAttribute('viewBox','0 0 10 10');car.setAttribute('class','am-caret');car.setAttribute('aria-hidden','true');
    car.innerHTML='<path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';
    btn.appendChild(car);
    var p=el('div','am-panel');p.hidden=true;p.setAttribute('role','dialog');p.setAttribute('aria-label','Your account');
    var head=el('div','am-head'),who=el('div','am-who');head.appendChild(avatar(m,true));
    who.appendChild(el('span','am-name',m.name));who.appendChild(el('span','am-mail',m.email));
    var chip=el('span','',null);chip.appendChild(el('span','am-role',m.role+(m.pending?' · waiting for approval':'')));who.appendChild(chip);
    head.appendChild(who);p.appendChild(head);

    if(m.real_admin){
      var sec=el('div','am-sec');sec.appendChild(el('p','am-lbl','Using the site as'));
      if(m.acting==='view'){
        sec.appendChild(el('p','am-note',m.using+' ('+m.using_role.toLowerCase()+'), read-only. Nothing you do is saved.'));
        var back=postForm('/view-as.php',{stop:'1'},'Back to admin');back.className='am-seg';back.style.marginTop='8px';sec.appendChild(back);
      }else{
        var f=postForm('/view-as.php',{back:location.pathname+location.search});f.className='am-seg';
        [['me','Admin'],['teacher','Teacher'],['student','Student']].forEach(function(o){
          var b=el('button','',o[1]);b.type='submit';b.name='as';b.value=o[0];b.setAttribute('aria-pressed',m.acting===o[0]?'true':'false');f.appendChild(b);
        });
        sec.appendChild(f);
        sec.appendChild(el('p','am-note',m.acting==='me'?'Teacher and Student switch to your test accounts, so you can use the site as they do.':'You’re using the test '+m.acting+' account. What you do is saved there.'));
      }
      p.appendChild(sec);
    }

    var ul=el('ul','am-list');
    ul.appendChild(item('/settings.php','Account settings','Name, picture, password'));
    ul.appendChild(item('/account.php#billing','Billing and membership',m.billing==='beta'?'Free during the open beta':null));
    if(m.teacher_tools)ul.appendChild(item('/students.php','My students','Practice since the last lesson'));
    if(m.student_tools)ul.appendChild(item('/practice.php','My practice',null));
    if(m.real_admin)ul.appendChild(item('/admin/','Admin pages','Logins, commands, mail'));
    var li=el('li');li.appendChild(postForm('/logout.php',{},'Log out'));ul.appendChild(li);
    p.appendChild(ul);

    btn.addEventListener('click',function(e){
      e.stopPropagation();
      if(open&&open.panel===p){close();return;}
      close();p.hidden=false;btn.setAttribute('aria-expanded','true');open={panel:p,btn:btn};
      var first=p.querySelector('button,a');if(first&&e.detail===0)first.focus();
    });
    p.addEventListener('click',function(e){e.stopPropagation();});
    slot.appendChild(btn);slot.appendChild(p);
  }
  function loginLink(slot){
    slot.textContent='';var a=el('a','am-login','Log in');a.href='/login.php?next='+encodeURIComponent(location.pathname+location.search);slot.appendChild(a);
  }
  function render(m){
    ME=m;
    document.querySelectorAll('[data-account-menu]').forEach(function(slot){
      if(m&&m.in)build(slot,m);else if(slot.getAttribute('data-account-menu')==='login')loginLink(slot);
    });
  }
  function start(){
    if(!document.querySelector('[data-account-menu]'))return;
    var st=el('style');st.textContent=CSS;document.head.appendChild(st);
    document.addEventListener('click',close);
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&open){var b=open.btn;close();b.focus();}});
    if(window.IA12_ME){render(window.IA12_ME);return;}
    fetch('/api/me.php',{credentials:'same-origin',cache:'no-store'}).then(function(r){return r.ok?r.json():null;})
      .then(function(j){
        // static pages: swap Log in / Join for the menu, and show the Admin link to admins
        if(j&&j.in){var sh=function(q,v){document.querySelectorAll(q).forEach(function(a){a.hidden=v;});};sh('[data-in-link]',false);sh('[data-out-link]',true);if(j.menu&&j.menu.real_admin)sh('[data-admin-link]',false);}
        render(j&&j.menu);
      }).catch(function(){});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
