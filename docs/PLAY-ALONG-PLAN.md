# Play along with real recordings: plan

Status: written Dec 18, 2026. Phase 1 (YouTube play-along) built on the Songs tab, not yet merged; tested with a stand-in player, not yet against real YouTube. Roadmap item 13 in `docs/SETUP.md`. Builds on the Songs tab charts (`docs/IREAL-PLAN.md`, `docs/SONG-LIBRARY-PLAN.md`) and the lesson book (`docs/INSTRUCTOR-PLAN.md`).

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

Songs tab, song card: **Play along with a recording** opens a panel under the song (`#ytPanel` in `chord-map/app.html`, code in the "play along with a recording" block next to follow mode).

- Paste a YouTube link (watch, youtu.be, shorts, embed or live links) and press Load or Enter, or use **Find it on YouTube** (a search for the title and composer in a new tab). A Spotify or Apple Music link gets a one-line explanation and the YouTube search.
- Press play on the video, then press **Tap on beat 1** (or T) on beat 1 of the chart's first bar and the next three bars. The first four taps count as bars in a row; any later tap snaps to the nearest bar and pins it there, so a band that drifts can be fixed mid-song. Tapping again near an earlier pin replaces it.
- The chart, the chord cards and the neck follow the video through follow mode: `follow.yt` is set and `follow.clock` reads the video's position through the taps, so everything that already follows the band follows the video. Repeats of the form carry on past the last tap at the last tempo. The band and the click stay silent.
- Space bar and Start / Stop play and pause the video. Tapping a bar while it plays jumps the video there.
- Speed 0.5× / 0.75× / 1× (YouTube's own speed), Chords Earlier / Later (50 ms), Loop this section (the section that's playing), Start the sync over.
- Saved per song on the device in `localStorage` key `iat-playalong-v1`: `{songId: {v: videoId, m: [[seconds, beat], ...], off, rate}}`. The song card's button reads "▶ Play along with the recording" once a song has a sync.
- The player is YouTube's IFrame API on `youtube-nocookie.com`, at least 200 px tall, nothing over it, paused when the panel closes.

## Phases

1. **YouTube play-along (first build).** Paste a YouTube link on a song card or in the Songs tab, pick or confirm the chart, tap to sync, play along with the neck following, slow down and loop. Syncs saved on the device (same store as My songs). The YouTube part stays free to everyone so it never sits behind the paywall (III.F.3.a); members get it inside the full app.
2. **Shared syncs.** Syncs saved to the account (with song library account sync), shared with a song, and teacher-assigned in the lesson book. A sync someone else made shows up for the same video and chart.
3. **Your own recordings.** Load an audio file from the device. Because it's a local file, the browser can hear it: we find the beats automatically (no tapping in most cases) and can offer a first guess at the chords for songs that aren't in the songbook, for the student to fix on the review screen like a photo import. This is the only route to "it figured out the chords for me".
4. **Spotify and Apple Music links** only as "find this tune" shortcuts (title and artist from the link), never playback, unless either service changes its rules.

## Open questions for Will

- Is YouTube-first OK, given Spotify and Apple Music are ruled out by their own terms?
- Should play-along be open to everyone (visitors too), which keeps us clear of YouTube's paywall rule, with the full chart tools still members-only later?
- Phase 3 auto chord guessing: worth building, or is picking from the songbook plus tap-to-sync enough?
