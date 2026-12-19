# Four-track recorder

Written Dec 19, 2026, from Will's ask: a better voice-notes app inside In All Twelve. Record an idea, stack more tracks on top like a little four-track, and later push iPhone voice memos straight in. Teachers should be able to make audio notes (a part played through, a spoken comment, two parts together) and attach them to a lesson. He sees it as a prominent feature and as a free way into the app. The competitor he named, Tape Notes, does the same kind of thing.

Roadmap item 16 in `docs/ROADMAP.md`. **Status: phase 1 built (Dec 19), open to everyone.**

## Direction: 12 Tracks (Will, Dec 19)

- **Name: 12 Tracks.** Will bought **12tracks.com** (Dec 19). Twelve tracks instead of four, and the 12 ties it to In All Twelve. The screen is still called "Recorder" with four tracks in the code until Will OKs the rename and the domain setup. Going to twelve is a small change: the track count is one constant (`NTR` in `recorder/recorder.js`); the work is the layout (twelve lanes need a compact, scrolling lane view on phones) and mixing cost.
- **Local storage stays in the app version too.** The App Store and Google Play apps keep recordings on the device (the native file system, so they appear in the Files app on iPhone), with no account needed.
- **Its own app, leading into In All Twelve.** 12 Tracks can be marketed as a free stand-alone recorder with In All Twelve attached as the "want to learn more about music? come on over" step: a link or tab into the fretboard map, songs and lessons.
- **Later: teachers in the app.** Music teachers could be promoted inside 12 Tracks and rated by students. Will sees this as part of the business plan. Not designed yet; it needs teacher profiles, a rating system with moderation, and terms for promoted listings.
- To do before launch under the name: a trademark search for "12 Tracks" in music software, point 12tracks.com at the site (Bluehost DNS, `docs/SETUP.md`), and decide whether 12tracks.com serves the recorder alone or redirects to `/recorder/`.

## Decisions so far

- **Its own screen** (Will, Dec 19, decision card): `/recorder/`, with a Recorder icon in the fretboard map's top bar (before Tools), a card on the homepage, and a home-screen shortcut (long-press the installed app). This is the one exception to the "one new top-bar icon" rule in `docs/FEATURE-ROADMAP.md`.
- **Local only, no account** (Will, Dec 19): the recorder passes audio from the microphone to the visitor's own storage and edits it there. Nothing is uploaded, so there's no storage cost for us and nothing to sign up for. Anyone can use it, logged in or not.

## How phase 1 works

- **Your tapes:** a list of recordings, newest first, with **New recording**, and a drop zone: **choose a file** or drop one to start a tape from a voice memo or any audio file.
- **A tape:** a title you can edit, a transport (back to start, a big **Record** button, Play/Stop, time), and four tracks. Each track has a name, **●** (record here next), **M**ute, **S**olo, Level, Pan and **Line up**, plus **Clear track** and **Bring in a file**. Its waveform shows where it sits; tap a waveform to move the playhead.
- **Overdubs:** press Record and the other tracks play while the armed track records. With **Click** on, a bar of count-in comes first (the click is never recorded). The next empty track is armed after each take.
- **Lining up:** each recorded file has the microphone on the left and, on the right, one 2 ms marker written at the exact moment the other tracks start. Finding the marker places the take to the sample; the browser's own figure for the trip out to your ears and back in through the mic (`outputLatency + baseLatency + the mic's latency`) is added. **Line up** (±300 ms) fixes the rest by ear. If the marker can't be found it falls back to an estimate and says so.
- **Bringing in voice memos:** `.m4a`, `.mp3`, `.wav`, `.aac`, `.flac`, `.ogg`, `.webm` up to 60 MB, by file picker or drag and drop (on a track, or anywhere). On iPhone: Voice Memos > … > Save to Files, then choose it. On a Mac: drag a memo straight out of Voice Memos. A `.caf` file gets a hint to use Save to Files instead.
- **Out:** **Download the mix** (stereo WAV of what you hear, levels, pans, mutes and solos included) and **Save to Files** (each track's file, through the share sheet where there is one).
- **Keys:** space plays and stops; R records.
- **Microphones:** a picker lists every input the browser sees (remembered): audio interfaces, and on a Mac an iPhone as "iPhone Microphone" (Continuity). **Hear myself** sends the mic to the speakers (headphones only).
- **Remembered** (`iat-recorder-v1` in localStorage): the open tape, each tape's playhead, the mic, Hear myself, Click, BPM and Count-in. Not reopened mid-recording, and the mic is never opened on load.

### Effects (Will, Dec 19)

Three sliders on every track, each sounding good at the low end and going somewhere strange at the top, the way cassette and lo-fi apps (Tape Cassette, Fly Tape, Reels) and the OP-1's tape mode work: one gesture, no menus.

- **Space** (0 to 1): dry, then a room, then a big hall; past 60% a dark echo starts repeating into the reverb, and near the top the dry sound sinks into a washed-out cloud.
- **Tape** (0 to 1): clean, then warm and glued (soft saturation and a gentle squeeze, the "that sounds good" zone up to about a third); past halfway it gets driven and darker, and past 45% wow and flutter start bending the pitch, until it's blown out.
- **Tone** (-1 to 1): flat in the middle; left is darker, then an old AM radio; right is brighter, then thin and airy.

**Reset effects** puts a track back to clean. Effects are kept with the tape (and in `tape.json` in folder mode), change live while playing, and are in **Download the mix** (which adds a 4-second tail when any Space is up). Recording itself stays clean: effects only change playback and the mix. Built with Web Audio nodes only (wave shaper, compressor, filters, one shared convolver reverb and feedback echo per output, LFOs on the source's detune), so there's nothing to download and it works the same offline.

### Where recordings are kept (Will, Dec 19)

The first time, the recorder asks:

- **In a folder on this computer** (Chrome and Edge on a computer; recommended there). People pick a folder (`showDirectoryPicker`). Every tape is written there as real files: one subfolder per tape, named `2026-12-19 Tape name (abcd)`, holding `tape.json` (its settings) and each track's audio file (`.m4a` from Safari and recent Chrome, `.webm` otherwise; recorded tracks have the mic on the left and a timing mark on the right). Clearing the browser can't touch them. The folder is remembered; on a later visit the browser may ask for permission again, which is one tap on **Reconnect** (until then new work is kept in the browser and written to the folder on reconnect). If the browser's data was cleared, picking the same folder again lists its tapes under **In your folder, not in this browser**, each with **Restore**.
- **In this browser** (the only choice on iPhone, Safari and Firefox): IndexedDB only, with persistent storage requested. Each tape has **Save to Files**: the share sheet where the device offers it (iPhone: Save to Files), otherwise a download of each track. iPhone visitors are told to add the recorder to the Home Screen first.

**Change** under the list brings the choice back. `P.store` in `iat-recorder-v1` holds it; the folder's handle is kept in the IndexedDB store `meta`.

### Storage


IndexedDB database `iat-recorder` (version 2): store `meta` (the folder handle), store `tapes` (title, BPM, and each track's name, level, pan, mute, solo, `start`, `nudge`, kind and length) and store `audio` (each track's file as a Blob, keyed `a<tape>-<random>`). After the first save the page asks for persistent storage (`navigator.storage.persist()`), so the browser doesn't clear it when space runs low.

Risks, said plainly on the page:
- In browser mode, clearing the site's data deletes the recordings. The page says to use Save to Files on what you want to keep. Folder mode avoids this on computers.
- **iPhone Safari** clears storage for sites not opened in 7 days, unless the site was added to the Home Screen. The page tells iPhone visitors to add it to the Home Screen and record from there.
- Private browsing windows may refuse storage; the page says so.

Recordings made in one browser aren't in another (Safari and the installed app on iPhone keep separate storage).

## Built to stay smooth with twelve tracks (Will, Dec 19)

Will's ask: whatever 12 Tracks is built on has to put **recording quality** and a **seamless feel** first, and must not bog down the phone, tablet or computer while it records and plays many tracks. Multitrack recorders tend to slow down as tracks pile up, so this is designed in now, before going from four tracks to twelve. Will has a full DAW of his own (written in C, some Python; all sound runs through C) with mic and MIDI tracks, an MPC-style kit builder and sampling, and offers it as a resource.

**Status: planned.** Checked against phase 1's code on Dec 19.

### Where phase 1 would strain at twelve tracks

- **Takes are compressed when recorded.** `MediaRecorder` saves AAC or Opus at 128 kbps, so every take loses a little quality before anyone hears it, and bouncing compounds it. Good for sharing, wrong for the master copy. (The mic's echo cancelling, noise suppression and auto gain are already off, which is right.)
- **Every track lives in memory, unpacked.** Each take is decoded to 32-bit audio at 48 kHz: about **11.5 MB a minute per track**, plus a stereo copy twice that size while it decodes. Twelve four-minute tracks is about 550 MB held at once. iPhone Safari closes a tab well before a computer would, so a full tape could crash on a phone.
- **Every track builds its whole effect chain, even at zero.** Each playing track makes about 17 audio nodes (an oversampled wave shaper, a compressor, six filters, two always-running wobble oscillators and more), whether or not Space, Tape or Tone is used. Twelve tracks is about 200 nodes running on every playback, which is where phones start to crackle.
- **Waveforms are worked out from the full audio** each time a tape opens, which means decoding everything first.
- What's already right: playback starts every track on one audio clock to the sample, the click is generated and never recorded, and storage stays on the device.

### The direction

1. **Record lossless, straight to the device.** Capture the mic with an `AudioWorklet` (the browser's real-time audio thread) as uncompressed audio (24-bit or 32-bit float WAV) and write it to the device in pieces as it records, through a background worker into the browser's private file system (OPFS) or the chosen folder. Memory stays flat however long the take, a crash keeps everything up to the last second, and the worklet knows the exact sample the take starts on, so line-up no longer depends on finding a marker (the marker stays as a check). Compressed copies are made only for sharing (`.12tracks`) and download.
2. **One "tape machine" engine on the audio thread.** Instead of a chain of browser nodes per track, one `AudioWorklet` mixes all twelve tracks, applies levels, pans and effects, and plays the click and band from the same clock. Effects cost nothing when a slider is at zero, and reverb is shared. The heavy work runs off the page's main thread, so scrolling, waveforms and voice captions can't cause dropouts, and the page can't stall the audio.
3. **Stream from storage, don't hold everything.** The engine reads each track from the device a couple of seconds ahead (the way desktop DAWs stream from disk), so memory is roughly the same for two tracks or twelve. Waveform outlines are saved with the tape, so opening a tape is instant.
4. **Will's C engine, where it helps.** C code can run inside the browser's audio thread by compiling it to WebAssembly (Emscripten), and the same C can run natively inside the iPhone/iPad store app. So the mixer, disk streaming, resampling and effects in Will's DAW may be reusable as-is, and later his sampler and kit builder could become 12 Tracks features. To decide once we've read the code: which parts are self-contained, whether they're free of desktop-only libraries, and how they handle real-time safety (no memory allocation or locks on the audio thread).
5. **The store app can go native for sound.** The Capacitor app shows the same page, but its audio can move to Apple's own audio engine (or the C engine) through a plugin, for the lowest latency, recording with the screen locked, and Bluetooth/interface handling. With the engine built as in 2 to 4, that switch doesn't change the app around it.

### Budgets to test against

Set before building, checked on real devices (an iPhone a few years old, an iPad, a Mac, a mid-range Android phone):

- **Twelve tracks, six minutes each, all with effects:** no dropouts on playback, no dropouts while recording a new take over eleven others.
- **Memory:** under about 300 MB on iPhone with a full tape open.
- **Opening a tape:** under a second to see it, under two to play.
- **Takes line up** within 1 ms of where the player played (headphones on a wired or built-in output; Bluetooth adds its own delay, `Line up` covers it).
- A **test tape** (twelve generated tracks) and a hidden stress page that counts dropouts (Chrome reports them) make this repeatable after every change.

### Build order

1. Test tape, stress page and the budgets above; measure phase 1 so we know the starting point (S).
2. Quick fixes inside today's code: skip effect nodes at zero, save waveform outlines, release memory for tracks not playing (S).
3. Lossless recording to the device through an `AudioWorklet` and worker (M).
4. The tape-machine engine with streaming, using Will's C code through WebAssembly if it fits (L).
5. Only then: twelve lanes and the 12 Tracks name, voice between takes, the `.12tracks` file, band tracks and the relay, all on top of the new engine.

### Open question to Will

- **Can we read the DAW code?** The easiest way is a GitHub repository added to this project, or a folder on his Mac shared with a thread. First look: the mixer, disk streaming and effects code, and the license of anything it borrows.

## Voice first (Will, Dec 19)

Will's ask: 12 Tracks should work **100% by voice**. Pick up the phone, iPad or Mac and say "record four bars at 100 BPM, go": the app counts in, plays a click the player hears, and records them, with the click **not** in the recording. Then "add another track", "record", "play it back", "delete track two", "add a fourth track", and every other everyday step, all by voice. Tapping, clicking and swiping still work the same, so it's voice first, not voice only. The same goes for In All Twelve (site rule in `docs/STYLE-GUIDE.md`, "Voice first").

**Status: planned.** Nothing voice-controlled in the recorder yet.

### What you can say (first list)

- **Record:** "record", "record four bars at 100", "record eight bars on track three", "record with a one-bar count-in", "punch in at bar five", "go", "stop", "again" (redo the last take), "keep it", "undo".
- **Click:** "click on", "click off", "tempo 92", "faster", "slower", "three four time", "no count-in".
- **Tracks:** "add a track", "add a fourth track", "delete track two" (asks "Delete track two?" and waits for "yes"), "clear track one", "rename track one to guitar", "arm track three".
- **Play and mix:** "play it back", "play from bar nine", "play track two only", "mute the click", "mute two", "solo three", "track one louder", "pan two left", "more space on the vocal".
- **Tapes:** "new tape", "open yesterday's tape", "call this tape Blues in A", "export the mix", "save to Files".
- **Help:** "what can I say?" lists the commands for the screen.

Each command shows a caption of what was heard and what happened, with Undo, like the fretboard map (`docs/VOICE-PLAN.md`). Anything that loses work (delete, clear, record over) asks first and needs a spoken "yes".

### Keeping the click out of the recording

The click is made by the app, never mixed into the file; the only way it gets in is **bleed**, the mic hearing it from a speaker.

1. **Headphones (or AirPods): nothing to do.** The mic never hears the click. The app suggests headphones when it sees none.
2. **Click through the speaker:** because the app knows the exact click sound and exactly when each click played (the same timing marker it already uses to line takes up), it can **subtract the click from the take** after recording: line up a copy of the click with the bleed, match its level and the room's colour, and take it out. Quiet ticks lift out well; a loud click in a live room leaves a trace, so the app also offers a soft click sound and a "click in the speaker, quietly" setting. This is our own build; the browser's built-in echo cancellation is made for voices and smears music, so it stays off for recording.
3. **A visual or haptic click** (a flashing beat on screen, or a tap on the wrist from an Apple Watch or a buzz from the phone in the store app) as the option with no sound at all.

### Voice while recording

- The mic is busy recording, so the voice listener hears the music too. While recording, only a few words count: "stop", "cut", "again", "keep it", spoken clearly over the playing. Stopping trims the spoken word off the end of the take.
- After "stop" the app listens for the next command for a few seconds without a wake phrase, so a session flows: "record" ... "stop" ... "play it back" ... "again".
- Hands-free start uses the "Hey 12" wake phrase or a held button, as on the map.

### Apple devices

- **iPhone, iPad, Mac:** the web recorder records on all three today. Browser speech recognition and recording from the same mic at once is unreliable in Safari, so full voice control while recording belongs to the **store app** (`docs/FEATURE-ROADMAP.md` competitor feature 3): it uses Apple's on-device speech recognition, records to the device's files, and can keep listening with the screen locked. The web version gets the commands between takes.
- **iPod touch:** Apple stopped making it in 2022; the last model runs iOS 15, which is older than the store app will support. Older iPods work only through the website, if at all.

### Build order

1. Voice commands between takes in the web recorder (same rules engine as the map, no AI step).
2. Click removal from speaker bleed, with a before/after check on real recordings from Will.
3. Store app with on-device listening during recording and while locked.

## Passing tapes between people (Will, Dec 19)

Will's ask: everything stays on the device, with decent file management, and people can **share whole sessions** (every track's audio plus the tape's settings) with other 12 Tracks users. One person records a part and sends the tape; a friend opens it on their phone, records another track on top, and sends it back. A small social recording app, "beautiful in the limitations it provides": get ideas down between people with just a phone, an instrument and a voice.

**Status: planned.** Today a tape can be downloaded as a mix or as separate files, not passed on whole.

### The tape file

- One file per tape, **`Song name.12tracks`**: a zip holding `tape.json` (title, tempo, meter, click, each track's name, level, pan, effects, line-up, who recorded it and when) and one compressed audio file per track. The original full-quality takes stay on the recording phone; the shared copy uses compressed audio (about 1 MB a minute per track) so a full twelve-track song fits in a message.
- Opens in 12 Tracks from Files, Messages, AirDrop, email or a drop on the tape list. It lands in **Your tapes** like any other, marked "From Sam".
- **File management on the device:** folders (or tags), search, sort by date, title or person, duplicate a tape, archive old ones, and see how much space tapes use. With the "folder on this computer" choice, each tape is already a folder you can see.

### Passing it back and forth ("pass the tape")

- **Send:** "Send to..." from a tape. Two ways:
  1. **Any app** (share sheet: AirDrop, Messages, WhatsApp, email). No account, nothing on our servers. Works on day one.
  2. **To a 12 Tracks friend** inside the app: their tape shows up in your **Inbox** with a note ("added bass, see what you think"). This needs a light account (a name and a friend code) and a **relay**: the file waits on our storage until the friend's phone picks it up, then it's deleted from our side (and anyway after 30 days). The tape still lives on the devices; our side is only the post office.
- **Adding to it:** the friend records on a free track. Each track shows who played it (initials and colour). Sending it back sends only the **new tracks** and changed settings, so the round trip is small, and the first person's tape gains the new track.
- **Two people change the same tape at once:** nothing is lost. If both added tracks, both are kept; if a track was changed on both sides, the incoming one becomes a copy ("Bass (Sam)"). The twelve-track limit is part of the charm: when it's full, someone bounces tracks down to make room.
- **Versions:** each send is a version you can go back to ("as Sam sent it, Dec 21").
- **By voice** (site rule): "send this to Sam", "what's new?", "open Sam's tape", "play Sam's track", "send it back".

### The social part, kept small

- **Friends only, both ways:** you add someone by their friend code or a link they sent you, and they accept. No public feed, no strangers' messages, no follower counts at first. That keeps it simple, safe for students, and cheap to run.
- **Bands:** a group of friends who all get the tape ("send to the band").
- **Later:** a public "song starters" shelf people can choose to post to, teachers sending tapes to students (ties to `docs/LEARNING-SUITE-PLAN.md`), and the promoted, student-rated teachers from "Direction: 12 Tracks".

### What it needs, and the catches

- **The relay costs a little and isn't "local only".** It breaks the rule that nothing leaves the device unless the person sends it, so files pass through and are deleted, end to end encrypted so we can't listen, and the privacy page says so. Bluehost shared hosting has limited space and file sizes; object storage such as Cloudflare R2 or Amazon S3 is the better home (about $0.015 per GB a month, and tapes are deleted after pickup). Goes in `docs/OPERATIONS.md` when chosen.
- **Phones both online at once (peer to peer)** would skip storage but fails when the friend's phone is asleep, so the relay comes first.
- **The App Store app is the real home for this:** it can register the `.12tracks` file type, appear in the share sheet, get Inbox notifications, and keep tapes in the Files app. The website can send and open `.12tracks` files by share sheet and download.
- **Safety and law:** 13+ (COPPA), block and report, delete my account and everything on the relay, and the copyright note that a tape is private between friends (`docs/RECORDING-PLAN.md`, legal notes).

### Build order

1. The `.12tracks` file: export a whole tape, open one, "From" labels, per-track "who played it". No servers.
2. File management: folders, search, space used.
3. Friend codes, Inbox and the relay (with the store app).
4. Bands, versions, then anything public.

### Will's answers (Dec 19)

- **The relay is fine:** a small server holds a sent tape until the friend picks it up.
- **One sign-in for both apps:** a 12 Tracks account is an In All Twelve account (same login, same friends), so moving from one app to the other needs no new sign-up.
- **Friends only for now.** Will is open to hearing the case for more open sharing. The case, for later: a public "song starters" shelf is how strangers find the app and each other (the way open collaboration apps grow), it gives teachers a place to be seen, and it makes 12 Tracks a better funnel into In All Twelve. The costs: moderation and reports, copyright takedowns (a DMCA agent, `docs/OPERATIONS.md`), storage that isn't deleted on pickup, and more care for under-18s. Revisit once friends sharing is in use.

## The band in 12 Tracks (Will, Dec 19)

Will's ask: bring In All Twelve's band into 12 Tracks, so a player can start an idea from a simple drum beat or a chord chart. Lay in a I-IV-V twelve-bar blues, add the bass line, play over it, and send it to someone who adds their part.

**Status: planned.** The band (`chord-map/band.js`: drums, bass and piano from a chart, eight grooves) only plays on the fretboard map today.

- **Band tracks:** a new kind of track that holds a chart and a groove instead of audio: "Drums", "Bass", "Keys", each with its own level, pan, mute and solo like any track. They count toward the twelve. They're played live by the same band engine, so changing the key, tempo or groove changes them at once; **Bounce** turns one into an ordinary audio track.
- **Starting a tape from a chart:** New tape > "Start with the band": pick a form (twelve-bar blues I-IV-V, minor blues, I-vi-ii-V, rhythm changes, a ii-V-I loop), a song from the songbook or My songs, an iReal Pro import, a Custom chart or a chart from a photo. Or just a drum beat with no chords.
- **By voice** (site rule): "start a twelve-bar blues in A at 100 with a shuffle", "just drums, rock beat, 90", "add the bass", "mute the keys", "change it to a quick change", "go to E flat", "two choruses then stop".
- **The chart on screen:** a slim bar strip above the tracks shows the chords and lights the bar playing, so whoever records knows where they are. A tap on it opens the chart on the fretboard map, and the map has "Record over this in 12 Tracks".
- **Passing it on:** a band track travels in the `.12tracks` file as a few lines of chart and groove, not audio, so it's tiny and the friend's app plays it with the same sounds. Bounced band tracks travel as audio.
- **Line-up:** the band and the click come from one audio clock, so takes over the band line up the same way they do over the click today.
- **What stays in In All Twelve:** the teaching side (the neck, shapes, targets, Phrases, lessons). 12 Tracks shows the chords, and "Learn what to play over this" opens the map, which is the funnel into In All Twelve.

Build: the band engine becomes a shared script both pages load (no copy), then band tracks, then the chart strip and voice commands. Size M to L.

## Looks (skins)
- Will (Dec 19) wanted a skin like an 80s/90s cassette four-track. Built: a **Clean / Cassette** switch at the top of the recorder (list and tape screens), kept in `iat-recorder-v1` as `skin` ('' or 'tape'), so it comes back on the next visit.
- Cassette is an original design in that era's style, not a copy of any brand's machine or logo: wood end cheeks, dark brushed panel, a cassette window whose reels turn while playing or recording (tape moves from the left pack to the right as the tape runs), piano-key transport, amber counter, LED level ladder, masking-tape track labels, tapes listed as cassette spines.
- All CSS in `recorder/recorder.css` under `.rc.skin-tape`: it re-points the page tokens inside the recorder, with fixed colors (the machine looks the same in day and night themes). Sound is the same in every look. Reels stop moving for people who ask for reduced motion.
- Later: more looks (e.g. a 70s reel-to-reel) can be added as another `skin-*` class and another button.

## Not yet

1. **Push voice memos from the iPhone share sheet.** A website can't appear in the iPhone share sheet: Safari doesn't support the Web Share Target API for Home Screen apps ([WebKit bug 194593](https://bugs.webkit.org/show_bug.cgi?id=194593)). Android and desktop Chrome do, so the installed app can take shared audio there (a `share_target` in the manifest plus a small service-worker handler that drops the file into IndexedDB). On iPhone this comes with the App Store app (`docs/FEATURE-ROADMAP.md` item 3): a share extension in the Capacitor wrapper. Until then: Save to Files, then choose it.
2. **Teacher audio notes in lessons.** This one needs the server, because a student has to hear what a teacher recorded. Plan: in the lesson editor (`/lesson.php`), an **Audio note** module where the teacher records or picks a tape; on save only that tape's mixdown (or its tracks) is uploaded to the account, using the private storage already built for takes (`api/takes.php`, `app/takes/`, 300 MB per person). The student's Lessons tab plays it. Only the teacher and that student can hear it.
3. **Send a tape to my teacher.** The same upload, started by the student from a tape. Off by default; nothing uploads unless they press it.
4. **Editing:** trim the start and end, split, move a track in time by dragging, loop a section, punch in.
5. **Offline:** the service worker could keep the recorder page itself, so it opens with no connection.
6. Better timing on Bluetooth headphones (they add 150 to 250 ms; Line up covers it for now).

## Files

- `recorder/index.php`: the page (open to everyone).
- `recorder/recorder.js`: the recorder; `recorder/recorder.css`: its look.
- `assets/take-player.js`: decoding, WAV writing (`encodeWav`), shared with the song takes in `chord-map/record.js`.
