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
