# Feature roadmap: closing the gaps with competitors

Written Dec 18, 2026. Roadmap item 14 in `docs/ROADMAP.md`. The numbers below are **competitor features 1 to 13**, a separate list from the roadmap items; write "competitor feature 3", never a bare "item 3". Will approved every feature below (Dec 18) and asked Claude to build as many as possible. He named placement and a simple experience as what makes or breaks them, so each feature here says where it lives, how a player uses it, and what it must not crowd.

Where these came from: the competitor SWOT and feature matrix in the report "In All Twelve: competitor SWOT and student pricing" (Claude Doc, Dec 18). The test for every feature: does it help a student understand the neck, or help a teacher teach? We are not becoming a song-lesson app.

Not on the list, on purpose: a big celebrity video-lesson library, games that score you on songs, and full tab or notation of copyrighted songs.

## Placement rules

These apply to every feature below. They extend the "App-first screens" rules in `docs/STYLE-GUIDE.md`.

1. **One new section at most.** The map keeps its section switch (top on computers, bottom tab bar on phones). Today: Map, Custom charts, Songs. This plan adds **Practice** for everyone, and **Lesson book** only for a student linked to a teacher. Five tabs is the most a phone tab bar holds; nothing else becomes a tab.
2. **The stage card only gets things that act on the neck.** Listen mode and the progress overlay go there, as one control each in the card's top row. Everything else lives in a section, a drawer or a sheet.
3. **The app bar stays one line.** One new icon only: **Tools** (tuning fork), which opens the tuner and metronome. Install, offline and export live in Settings or in the "..." menu on a chart.
4. **Drawers and sheets, not new pages.** A feature opens over the page (side panel on computers, bottom sheet on phones) and closes back to where you were, like the Song library and Your charts drawers.
5. **Every feature has a voice command and a Help entry.** Voice phrases are listed per feature and get added to the command list in `docs/VOICE-PLAN.md` when built.
6. **One mic at a time.** Listen mode, Sing it, the tuner and voice commands all use the microphone. Turning one on turns the others off, with a one-line caption saying so.
7. **Free stays free.** Maps, tuner, metronome, a starter set of drills, and YouTube play-along (YouTube's terms forbid charging to watch embedded videos) stay open. Paid student features are marked "Members" below. The split follows the student price Will chose (Dec 18: $5 a month or $40 a year, teachers free). It's a beta price that may change, so no amounts are shown on the site.

## Where everything goes

```
App bar:  Back | Title | Key and scale | Theme | Ask/Voice | Tools* | Settings | Help
                                                  (* new: tuner + metronome sheet)

Section switch:  Map | Custom charts | Songs | Practice* | Lessons*
                                              (* new; Lessons for every student, Dec 19)

Stage card top row:  chord type | shape | neck view (+ Progress*) | size | Hear me play*

Songs tab:      Song library drawer (+ Community filter*) | Import (+ photo*) | Play along*
Chart "..." menu:  Share | Print or PDF* | MIDI* | Send to a student
Settings:       Install the app* | Offline status* | Sounds and grooves
Teacher pages:  /students.php  students list > student > Since last lesson + Lesson book (> /lesson.php editor)
```

## The features

Status for each: Planned, Building, or Live. Sizes are rough: S (a day or less), M (a few days), L (a week or more).

### Now: ships with Stripe

**1. Lesson book and assignments.** Members. Size L. Plan: `docs/INSTRUCTOR-PLAN.md`. **Status: Live (first version, Dec 18). Dec 19: renamed Lessons, lesson dates, tune grips, students' own lessons.**
- Where: a **Lessons** tab for every student (Dec 19; first shown only to students with a teacher). Teachers write pages from `/students.php` > student > Lesson book (`/lesson.php`).
- How: the student opens the tab and sees paper-style tabbed pages; each block (chord, voicing, chart, tune, note, video) opens on the map with one tap, already set up. New pages show a dot on the tab.
- Voice: "open my lesson book", "next page", "play this tune".

**2. Practice reports for teachers.** Members. Size M. Plan: `docs/INSTRUCTOR-PLAN.md` (practice logging, Dec 18 decision). **Status: Live** (practice history on the student page, plus ticked lesson-book practice items); the student's This week waits for the Practice tab.
- Where: the teacher's `/students.php` > student > **Since last lesson** panel, at the top. The student sees the same summary as **This week** at the top of the Practice tab, so nothing is hidden from them.
- How: time practised by day, tunes played, keys and shapes used, drills done and their scores. Logged only for signed-in students, in our own database (never Google Analytics). Students are told in sign-up and in Settings.
- Voice: "how much did I practise this week".

**3. Installable app, then store apps.** Free. Size M (installable), L (store apps). Roadmap item 5. Status: installable app **Live** (Dec 18); store apps Planned.
- Where: Settings > **Install the app**, plus one dismissible banner after a player's third visit. Never a pop-up on the first visit.
- How: a web app manifest and service worker so it installs to the home screen and opens full screen. Then Capacitor wraps the same pages for the App Store and Google Play. Payments stay on the website through Stripe.
- Voice: "install the app" (opens Settings at the Install button, or the steps for this browser).
- As built: Chrome, Edge and Android get one Install button. iPhone and iPad (Share > Add to Home Screen) and Safari on a Mac (File > Add to Dock) get the steps instead, since those browsers have no button a page can press. The app opens on the fretboard map with the last instrument; long-press the icon for Guitar, Bass or Piano. The title bar follows the light or dark theme. With no connection it shows a "You're offline" page; real offline use is item 13. On iPhone the installed app has its own storage, so people sign in again there.

**4. Tuner and metronome.** Free. Size S each. **Live (Dec 18).** Practice tab copy waits for that tab; the band row already had a Click checkbox, which plays the click alone when the band is off.
- Where: the **Tools** icon in the app bar opens a small sheet with two tabs, Tuner and Metronome. The Practice tab has the same two at its top. The band row also gets a **Click** chip, so a chart can play with just the click.
- How: the tuner shows the note and a needle (standard tuning first, then drop D, DADGAD and bass). The metronome has tempo, tap tempo and beats per bar, and it shares the tempo with the band.
- Voice: "tune up", "click at 90", "stop the click".

### Next

**5. Hear me play (listen mode).** Members (a short free try). Size M.
- Where: one **Hear me play** button (ear icon) at the end of the stage card's top row, so it acts on the neck you're looking at.
- How: turn it on and each note you play lights on the neck where it sits in the current box, green if it's in the scale, red-outlined if it isn't. Reuses the pitch detection built for Sing it (PR 71). Single notes first; chords later.
- Voice: "listen to me", "stop listening".
- Status: Live (Dec 18). Guitar and bass maps; hidden on the piano map for now. Uses `micTake('listen',...)`, so it turns off Sing it, the tuner or voice commands and they turn it off. Open to everyone until Stripe is on; the members-only split and free try come with Stripe.

**6. Fretboard and ear-training drills.** Starter drills free, the rest Members. Size M.
- Where: the **Practice** tab, as a row of drill cards above This week. Each drill runs on the same stage and neck, so nothing new to learn.
- How: drills are Find the note, Name the interval, Major or minor (by ear), Target notes over changes, and Same chord in all five shapes. Answer by tapping the neck, or by playing it with Hear me play on. Ten questions a round, a score at the end, and wrong answers come back next round.
- Voice: "start a note drill", "quiz me on intervals".
- Status: Live (Dec 18). All five drills, a score per round, misses kept on the device (`iat-drills-v1`) and asked first next round. Drills run on a bare neck (box outline only) and hide the chord row while they run. The tuner and metronome sit in a folded "Tuner and metronome" row at the top of the tab. On the piano map only the two ear drills run. Dec 18 (Will's feedback): "Major or minor" became **Hear the chord** (major, minor, dominant 7, augmented), with an "Include inversions" option; the answer shows the voicing on the neck with root position and inversion buttons. Find the note and Hear the chord hide the shapes, since they don't use the box. This week (item 2) and the starter/member split are still to come.

**7. Short concept clips, plus teacher clips.** Free. Size M (filming is Will's). **Status: Planned.**
- Where: a small **Watch, 1 min** link in Help for each view (Map, Targets, Custom charts, Songs, Band), and a **?** in the stage caption that opens the clip for the current view. Teachers add their own clips as a Video block in the lesson book.
- How: clips play in a dialog over the page and close back to where you were. Teacher clips are a YouTube or Vimeo link first (no video uploads on shared hosting).
- Voice: "show me how this works".

**8. Play along with YouTube.** Free (YouTube's terms). Size L. Plan: `docs/PLAY-ALONG-PLAN.md` (PR 79). **Status: Phase 1 live (Dec 18).** It listens to the recording instead of asking for taps.
- Where: Songs tab > a tune > **Play along**. The video player sits beside the chart on computers and above it on phones, never covered.
- How: paste a YouTube link, tap along on the downbeats once to sync, then the chart and neck follow the recording.
- Voice: "play along with this video".

**9. More grooves and better sounds.** Free. Size M per batch. Plan: `docs/IREAL-PLAN.md` (next ideas). **Status: Planned** (Funk and Reggae added Dec 18).
- Where: the existing Groove picker in the band row; sound choices in Settings > **Sounds and grooves**. Nothing new on the stage.
- How: add samba, Afro 12/8, gypsy, shuffle, country, ballad and funk. Add Rhodes and organ, plus Will's own recordings of real instruments.
- Voice: "bossa groove", "switch to Rhodes".

### Later

**10. Community charts and chart photo import.** Members to share, free to browse. Size L. Plans: `docs/SONG-LIBRARY-PLAN.md`, `docs/CHART-PHOTO-PLAN.md`. **Status: photo import Live (Dec 18); Community charts Planned.**
- Where: the Song library drawer gets a **Community** source filter beside the songbook and My songs. The Import button in Songs gets **From a photo**.
- How: as in those plans. Community charts need the member's licence confirmation and admin approval.

**11. Progress map.** Members. Size M. **Status: Planned.**
- Where: **Progress** joins the Neck view picker on the stage card, and its summary sits in the Practice tab. No new control.
- How: the neck shades each box and key by how much you have practised and how well you scored in drills, so gaps show at a glance. A small streak count (days practised in a row) sits next to This week. No points, levels or badges.
- Voice: "show my progress".

**12. Export charts as PDF and MIDI.** Members. Size S to M. **Status: Planned.**
- Where: the **...** menu on a chart card (Custom charts and Songs), beside Share: **Print or PDF** and **MIDI**.
- How: Print uses a print stylesheet of the lead-sheet chart (no new PDF library). MIDI writes the band's parts from the same scheduler that plays them.
- Voice: "print this chart", "export MIDI".

**13. Offline use.** Free. Size M. Depends on 3. **Status: Planned** (today only a "You're offline" page).
- Where: nothing to tap. Settings shows a one-line **Available offline** status and a list of what's saved.
- How: the service worker keeps the map, sounds and your saved charts. Practice logs wait on the device and sync when back online.

### Placed under these rules, but not competitor features

These are roadmap items in `docs/ROADMAP.md`, listed here only for where they sit in the app.

**Record yourself over the band** (roadmap item 15). Members later (admins only for now). Size M. Plan: `docs/RECORDING-PLAN.md`. **Status: Built Dec 19, admins only.**
- Where: a **Record yourself** row at the bottom of a song's controls in Songs; teachers hear shared takes on the student's page.
- How: Record starts the band from the top; the take keeps your mic and the band as separate channels, lined up and mixed on playback, saved to your account, shareable with your teacher.
- Voice: "record me", "stop recording".

**Four-track recorder, to become 12 Tracks** (roadmap item 16). Free, no account. Size L. Plan: `docs/RECORDER-PLAN.md`. **Status: Built Dec 19.**
- Where: its own screen, `/recorder/` (Will chose it Dec 19), with a Recorder icon in the map's top bar before Tools (the one exception to rule 3), a homepage card and a home-screen shortcut.
- How: record, overdub up to four tracks with click and count-in, bring in voice memos, mix, download. Everything stays on the device.
- Voice: none yet (space plays, R records on the recorder screen).

## Build order

1, 4 and 3 first, because they are what the student price pays for and what a teacher expects on day one. Then 5 and 6 together, since they share the Practice tab and the pitch detection. Then 2, which needs 1 and the drills to have something to report. 7 to 13 follow in order, except 8, which went live first (PR 79, roadmap item 13).

Each feature gets its own PR, with screenshots of where it sits on a computer and a phone, before it merges.
