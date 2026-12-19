<?php
/* Privacy page. Keep it in step with what the site really does: docs/ANALYTICS.md (analytics), api/voice-miss.php
   (missed commands), api/chart-photo.php (chart photos), app/bootstrap.php (accounts, cookies). */
require __DIR__ . '/app/bootstrap.php';
$contact = SUPPORT_EMAIL;   // the address people write to about their data
page_top('Privacy'); ?>
<h1>Privacy</h1>
<p class="muted">Last updated December 19, 2026</p>

<p>In All Twelve is a music theory site. We collect as little as we can, we don’t sell anything about you, and we don’t show ads. Here is everything the site keeps or sends, and how to switch off what you don’t want.</p>

<h2>Usage statistics (Google Analytics)</h2>
<p>We use Google Analytics to learn which parts of the site people use, which songs are popular, and where the app gets in people’s way, so we can fix it. It records things like pages and sections opened, songs opened and played, which buttons are used, taps that don’t seem to work, and errors. It also records the usual details Google Analytics collects, such as your approximate location, device and browser.</p>
<p>It never receives what you type or say to the app, your email or name, your photos, or the titles of songs and charts you made yourself. Advertising features and Google signals are off.</p>
<ul>
  <li>If your browser sends Global Privacy Control or Do Not Track, we don’t load Google Analytics at all.</li>
  <li>Visitors in the EU, UK and Switzerland are counted without analytics cookies.</li>
  <li>You can turn it off on this device here at any time:</li>
</ul>
<div class="panel" id="gaPanel">
  <p id="gaState" class="muted">Checking…</p>
  <button type="button" class="btn ghost" id="gaToggle" hidden>Turn off usage statistics</button>
</div>
<p class="muted">Google’s own description: <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites that use its services</a>.</p>

<h2>Your account</h2>
<p>If you sign up, we keep your email, the name you give, whether you’re a teacher or a student, whether your account is approved, and a scrambled copy of your password (we can’t read it). We email you about your account only: approval and password resets. To log in safely we briefly note the internet address of failed log-in attempts, to slow down password guessing.</p>
<p>When paid memberships start, payments go through Stripe. We never see or keep your card number; we keep only Stripe’s customer and membership reference.</p>

<h2 id="practice">Practice history for you and your teacher</h2>
<p>When a student is logged in, the fretboard map keeps a simple practice history on our server, so the student and their teacher can see what was worked on between lessons. About every 30 seconds of actual use it notes how long, which part of the app, the song or chart open (its title, key and tempo, and whether the band was playing), the instrument, and the key and position on the map. Time with the app open but unused isn’t counted. It never includes anything you type or say, and none of it goes to Google Analytics.</p>
<p>Only you, the teachers you’re linked with on In All Twelve, and site admins can see it. Nothing is kept for visitors who aren’t logged in or for teacher accounts. We delete entries after 13 months, and you can see yours under <a href="/practice.php">My practice</a> or ask us to delete it.</p>

<h2 id="takes">Recordings you make (takes)</h2>
<p>When you press Record on a song, the app records your microphone and the band while you play, and only then. Your browser shows that the microphone is on, and it turns off when you stop. Nothing is recorded in the background, and voice commands, the tuner and Hear me play never record.</p>
<p>A take is saved on our server in your account. Only you can play it. If you choose to share a take with your teacher, that teacher can play and download it too; stop sharing and they can’t. Site admins don’t listen to takes, and the site gives them no way to. We never send takes to Google Analytics or anyone else, never use them to train anything, and never make them public.</p>
<p>Delete a take at any time with its Delete button; it’s gone from our server straight away. If you ask us to delete your account, your takes are deleted with it. Please record only yourself, or people who have agreed to be recorded, and only music you have the right to record. Takes are for people 13 and older.</p>

<h2 id="recorder">The four-track recorder</h2>
<p>Everything you record or bring into the <a href="/recorder/">recorder</a> stays in your browser on your device. If you choose a folder on your computer, it’s also saved there as ordinary audio files. It isn’t uploaded, we never receive it, and no account is needed. The microphone is on only while you record. If you keep recordings in the browser only, clearing this site’s data deletes them, so save anything you want to keep to your files.</p>

<h2>Voice and typed commands</h2>
<p>When you talk to the app, speech is turned into text by your browser: Chrome uses Google’s speech service and Safari uses Apple’s. The app itself works with the text on your device.</p>
<p>When the app doesn’t understand a command, it sends us just the words (no recording), with what it was showing at the time, so we can teach it new phrases. If you’re logged in, it’s linked to your account. You can stop this under <b>Tell the app</b> in the fretboard map: untick “Help teach it”.</p>

<h2>Photos of chord charts</h2>
<p>When you import a chart from a photo, the photo is sent to Anthropic’s Claude service to read the chords, and the chords come back to you to check. We don’t keep the photo, and Anthropic doesn’t use it to train its models. We keep a one-line note that a photo was read, for your daily limit and our costs.</p>

<h2>Stored on your device</h2>
<p>Your settings (including which microphone you record with), the songs you import and the charts you make are kept in your browser on this device, not on our server (apart from the titles in your practice history, above). Clearing your browser’s site data removes them. To offer the app at the right time, the site also counts your visits and remembers whether you installed it or said “Not now”, on this device only. Its small offline helper (a service worker) keeps only the “You’re offline” page, never your pages or account.</p>

<h2>Cookies</h2>
<ul>
  <li><b>iat_session</b>: keeps you logged in (30 days).</li>
  <li><b>iat_theme</b>: remembers light or dark mode (one year).</li>
  <li><b>Google Analytics cookies</b> (<b>_ga</b> and <b>_ga_…</b>): tell repeat visits apart, unless you’ve turned statistics off.</li>
</ul>

<h2>Messages you send us</h2>
<p>When you use the <a href="/contact.php">contact form</a>, your name, email and message come to us by email so we can reply. The site also notes that an email was sent (to whom, the subject and when) for 90 days, so we can check it arrived. We keep the internet address of each message for a day, to stop spam.</p>

<h2>Who runs the site for us</h2>
<p>Bluehost hosts the site and its database in the United States. Cloudflare sits in front of it to keep it fast and block attacks. Google Analytics, Anthropic (chart photos) and, later, Stripe (payments) are used only as described above.</p>

<h2>Your choices</h2>
<p>You can ask us to show you, correct or delete what we keep about you, including your account.<?php if ($contact): ?> Write to <a href="mailto:<?= h($contact) ?>"><?= h($contact) ?></a> or use the <a href="/contact.php">contact form</a>.<?php else: ?> Write to us from the email on your account.<?php endif; ?> The site is not meant for children under 13, and we don’t knowingly keep their details.</p>

<script>
(function(){
  var K='iat-no-analytics',st=document.getElementById('gaState'),bt=document.getElementById('gaToggle');
  function off(){try{return localStorage.getItem(K)==='1';}catch(e){return false;}}
  var gpc=navigator.globalPrivacyControl===true||navigator.doNotTrack==='1'||window.doNotTrack==='1';
  function show(){
    if(gpc){st.textContent='Your browser asks sites not to track it, so usage statistics are already off here.';bt.hidden=true;return;}
    st.textContent=off()?'Usage statistics are off on this device.':'Usage statistics are on for this device.';
    bt.textContent=off()?'Turn usage statistics back on':'Turn off usage statistics';bt.hidden=false;}
  bt.addEventListener('click',function(){try{if(off())localStorage.removeItem(K);else localStorage.setItem(K,'1');}catch(e){}
    show();st.textContent+=' The change applies from the next page you open.';});
  show();
})();
</script>
<?php page_bottom();
