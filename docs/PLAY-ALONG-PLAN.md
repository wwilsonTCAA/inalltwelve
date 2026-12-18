# Play along with real recordings: plan

Status: phase 1 live Dec 18, 2026. Will (Dec 18) asked to drop tap-to-sync ("next to impossible for someone to get right") and make getting a video in easier, so the app now listens and syncs by itself and offers a list of recordings.

## Goal

Will (Dec 18): a student pastes an Apple Music, Spotify or YouTube link, the app plays that recording, and the chords light up as the song goes, so the student can play along and see every change on the neck.

## What each service allows

The short version: **YouTube works. Spotify and Apple Music don't**, because both forbid exactly this (their songs kept in time with anything on screen) and both forbid it inside a paid product.

| Service | Can we play it in our page? | Can we keep chords in time with it? | Inside a paid membership? | Verdict |
|---------|-----------------------------|--------------------------------------|----------------------------|---------|
| **YouTube** | Yes, the official embedded player and its IFrame API, free, no sign-in for the student | Yes. The API tells us the playing position (`getCurrentTime`) many times a second; our chart sits beside the player | The player itself must not be paywalled: "must not charge users to watch content in an embedded YouTube player" (Developer Policies III.F.3.a). Selling our own app around it is allowed (III.G.2.a) | **Use it** |
| **Spotify** | Only for Spotify Premium listeners, through the Web Playback SDK | No: "Do not synchronize any sound recordings with any visual media" (Developer Policy III.6) | No: streaming apps may not be sold (IV.2–IV.3). New apps are also capped at 5 test users unless the company has 250,000 monthly users | **Out** |
| **Apple Music** | Yes for Apple Music subscribers, through MusicKit JS (needs the $99/yr Apple Developer Program) | No: "MusicKit Content cannot be synchronized with any other content" (MusicKit terms 3.3.6) | No: apps may not "require payment for or indirectly monetize access to the Apple Music service" | **Out** |
| **The student's own audio file** (an MP3 or M4A they bought or recorded, a teacher's recording, a lesson take) | Yes, it plays on their device and never leaves it | Yes, and we can even listen to it (see phase 3) | Yes, it's their file | **Use it (phase 3)** |

Sources: [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies), [YouTube Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality), [Spotify Developer Policy](https://developer.spotify.com/partner/documentation/policy), [Spotify extended access criteria](https://developer.spotify.com/blog/2025-04-15-updating-the-criteria-for-web-api-extended-access), [Spotify dev mode change, Feb 2026](https://techcrunch.com/2026/02/06/spotify-changes-developer-mode-api-to-require-premium-accounts-limits-test-users/), [MusicKit 3.3.6 as quoted on Apple's forums](https://developer.apple.com/forums/thread/838157).

What a Spotify or Apple Music link can still do: we read the title and artist from the link (no playback), find the tune in the songbook, and offer "Play it on YouTube" with a search for the same recording. The student never sees a dead end.

YouTube rules we design around: the player stays at least 200 × 200 px (we use 480 × 270 or bigger), nothing is drawn on top of it, it is always visible while playing (no hidden audio-only player), and we never separate or download the audio. Chords go beside or below the video, never over it.

## Where the chords come from

Nobody hands us chord timings for an arbitrary recording. There is no public API for it (Chordify and the like don't offer one), and YouTube doesn't let a web page hear the audio. So the chart and the timing come from two separate places:

1. **The chart** is one we already have: a songbook tune, an iReal import, a photo import, a teacher's chart, or one the student types. Most of the time the student just picks the matching tune.
2. **The timing** comes from a quick **sync**: the student taps on beat 1 of a few bars while the recording plays, and the app works out where each bar of the chart falls in the recording.

### How sync works

- **Tap to sync.** Press Sync, play the video, and tap the space bar (or the big Tap button) on the downbeat of bar 1, then on a few more downbeats. Four taps are enough for a steady studio track; the app fits the tempo and the start point and the chart starts following.
- **Fix it as it plays.** If the band speeds up, a tap anywhere later pins that bar to that moment and the bars in between stretch to fit (each tapped bar is a marker; times between markers are spread evenly). The Chords Earlier / Later buttons shift the whole chart by 50 ms at a time.
- **Form differences.** Recordings rarely follow the chart exactly: intros, a solo section played three times, a tag. The sync screen shows the chart's form ("Intro, A A B A × 3, Tag") and the student can drag sections into the order the recording plays them, or add a vamp bar for an intro. Saved with the sync.
- **Key and capo.** If the recording is in a different key from the chart, or the student uses a capo, the existing key letters on the song card move the chart to match.
- **Saved sync.** Each sync is saved with the song as a small list: video ID, markers (bar → seconds), section order, key. A synced song opens straight into play-along next time. Teachers can sync once and assign it in the lesson book so students never sync at all.

### While it plays

- The chart lights the current bar exactly like Play chart does today, and the neck, chord grids and topline follow, driven by the video's clock instead of the band's.
- **Slow down:** 0.5×, 0.75×, 1× using YouTube's own speed setting (the API allows it). Chords stay in time because everything is keyed to the recording's position.
- **Loop a section:** tap two bars (or a section name) and the video jumps back at the end of the loop.
- **Count-in:** optional click before the loop restarts.
- **Band:** off by default (the recording is the band). Optional quiet click or bass doubling later.
- **Voice:** "play along with Autumn Leaves", "slower", "loop the bridge", "nudge earlier".

## What's built (phase 1)

Songs tab, song card: **Play along with a recording** opens a panel under the song (`#ytPanel` in `chord-map/app.html`; code in the "play along with a recording" block next to follow mode; listening in `chord-map/listen.js`).

**Choosing a recording, with no link copying in the usual case**
- The panel opens on a list of YouTube recordings of the song (title + composer), with thumbnails: tap one. A search box underneath finds others. This uses `api/yt-search.php` (YouTube Data API `search.list`, embeddable videos only, answers cached on the server for a week, 25 searches per visitor a day). It needs `youtube_api_key` in `app/config.local.php`; free quota is 100 searches a day, and the cache means each song is searched once a week at most.
- Without the key (or when the quota runs out), the panel shows **Paste the link** (reads the clipboard in one tap; falls back to a box) and **Find it on YouTube** (opens a search in a new tab; coming back to the page makes the Paste button pulse). A YouTube link pasted anywhere on the panel or dragged onto it is used at once. Spotify and Apple Music links get a one-line explanation.

**Syncing by listening (no tapping)**
- The first time a recording plays, the app asks for the microphone and listens to the speakers. `listen.js` turns each slice of sound into a loudness-change number plus 12 pitch-class levels (and the low end separately for the bass note), then throws the sound away. Nothing is recorded or sent.
- Every 1.5 s, on the last 12 to 26 s it heard: find the tempo (onset autocorrelation, nudged toward the chart's BPM), track the beats (dynamic programming), take pitch classes between beats, and slide the chart's chords along them in all 12 keys, at the beat and at half the beat, scoring chord-tone match, sound changes where the chart changes chord, bass roots at chord changes and accents at bar starts. It locks once two analyses in a row agree with a clear winner (about 15 to 20 s of music), then pins each bar's downbeat to the video time.
- While it plays it keeps listening and extends the pins, so tempo drift is followed. If the recording goes somewhere the chart doesn't (an extra chorus, a skipped section) and two analyses agree on that, it follows the recording from there.
- If the recording is in another key than the chart, it says so ("This recording is in C, not B♭") with a **Move the chart to C** button. It never moves the key by itself.
- The microphone turns off when the video pauses or ends; once a recording has been heard to the end it's marked done and later plays use the saved pins with no microphone. **Listen again from here** clears the pins; **Earlier / Later** shift the chords 50 ms.
- Too quiet (headphones, volume down): it says it can't hear the song and to use the speakers.
- Tested on synthetic recordings (12-bar blues with drums, walking bass and comping) at 92 to 176 BPM, in three keys, with intros and tempo drift: all landed on the right bar, within about 10 ms of the beat. Not yet tried on real recordings; dense or rubato recordings will be harder.

**Real recordings: bar 1 set once by a teacher, shared with everyone (Dec 18).** Will's live test of Mr. P.C. (Coltrane, about 256 BPM) through MacBook speakers and mic: the listener found the beat steadily (no missed beats over two minutes) but never found the bar. The chords come through muddy, and 8 of the blues' 12 bars are the same C minor chord, so every bar position scored within 1% of the others. Will chose (decision card) to have a teacher set bar 1 once per recording and share it:
- Teachers and admins (`/api/me.php` now says `teacher`) see **Bar 1 is now** and **Share this timing** in the panel, for songbook tunes (`bk-` ids). Pressing Bar 1 is now as a chorus starts: the moment (less the speaker-to-mic delay) becomes chart beat 0; once two looks agree on the tempo, the tracked beats are counted from the nearest beat to that moment and pinned. The chords never override it (`EAR.human`: no chord-based relock, no key offers). The listener often hears fast tunes at half tempo (Mr. P.C. live: 128 instead of 256), so the anchor takes the tempo octave nearest the chart's BPM; a recording at half or double the chart's tempo would need the chart's BPM changed first. Live, the listener also heard Mr. P.C. at about 200 instead of 256, so a **second press** at the next chorus sets the tempo exactly (one chorus over the time between presses) and pins the chart at once; the listener then holds that tempo and keeps in step.
- After lock, pins are extended by beat continuity: heard beats that land within 0.3 beat of where the pins expect a beat are pinned, whether or not the chords agree. That keeps tempo drift followed on busy recordings (also for listener locks).
- **Share this timing** saves the pins to `api/play-sync.php` (table `play_syncs`, key song + video, created on first use; also in `app/schema.sql`). Anyone opening that song's panel sees those recordings first under **Ready to play along**; picking one copies the pins and plays with no microphone. **Stop sharing** removes it. A device's own timing wins over a shared one.
- Tested on a synthetic Mr. P.C. at 200 BPM through Chromium's fake mic: tap at a chorus start, lock 4 s later on the right bar, shared, then a second browser picked it and followed with no mic, same bar.
- Still listening for 25 s or more without a lock, it now says busy recordings can take a while and that headphones keep the song from the microphone.

**While it plays** (unchanged): the chart, chord cards and neck follow the video through follow mode (`follow.yt`, with `follow.clock` reading the video's position through the pins); space bar and Start / Stop play and pause the video; tapping a bar jumps there; speed 0.5× / 0.75× / 1×; Loop this section.

**Timing and debugging.** Heard sound is stamped with the speaker-to-mic delay: measured once per device (debug panel, 8 clicks, `localStorage` `iat-ear-lat-v1`) or estimated from the browser's reported latencies. Chords light 80 ms early (`YT_LEAD`). Tempos from 45 to 320 BPM (Will's first real test, Mr. P.C. at about 260, was heard at half tempo before Dec 18's fix). Opening the map with `?debug` shows a panel (delay used, last analysis, beat error in ms) and posts each analysis's numbers to `api/play-debug.php`; admins read them at `/admin/play-debug.php` (last 400 lines in `app/cache/play-debug.log`).

Saved per song on the device in `localStorage` key `iat-playalong-v1`: `{songId: {v: videoId, m: [[seconds, beat], ...], off, rate, done}}`. Opening the page with `?debug` exposes `window.__yt` and logs each analysis, for tests.

## Phases

1. **YouTube play-along (first build).** Paste a YouTube link on a song card or in the Songs tab, pick or confirm the chart, tap to sync, play along with the neck following, slow down and loop. Syncs saved on the device (same store as My songs). The YouTube part stays free to everyone so it never sits behind the paywall (III.F.3.a); members get it inside the full app.
2. **Shared syncs.** Syncs saved to the account (with song library account sync), shared with a song, and teacher-assigned in the lesson book. A sync someone else made shows up for the same video and chart.
3. **Your own recordings.** Load an audio file from the device. Because it's a local file, the browser can hear it: we find the beats automatically (no tapping in most cases) and can offer a first guess at the chords for songs that aren't in the songbook, for the student to fix on the review screen like a photo import. This is the only route to "it figured out the chords for me".
4. **Spotify and Apple Music links** only as "find this tune" shortcuts (title and artist from the link), never playback, unless either service changes its rules.

## Open questions for Will

- Is YouTube-first OK, given Spotify and Apple Music are ruled out by their own terms?
- Should play-along be open to everyone (visitors too), which keeps us clear of YouTube's paywall rule, with the full chart tools still members-only later?
- Phase 3 auto chord guessing: worth building, or is picking from the songbook plus tap-to-sync enough?
