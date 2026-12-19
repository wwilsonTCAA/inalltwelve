# Licks and arpeggios: plan

Written Dec 19, 2026. Roadmap item 16 in `docs/SETUP.md`. Status: **Phase 1 live** (Dec 19): the starter set, the player in Songs, and the Lick module in Lessons.

## What Will asked for

"An arpeggio/lick section where a lick could be written to show a specific lick. There's a lot of jazz phrases that are very popular, and I wanna be able to capture them in a way that is easy to show the user visually, and perhaps if the instructor is allowed to upload a quick iPhone recording."

The multitrack recorder he described in the same message is a separate piece of work. Licks reuse its storage for the instructor's audio clip (recording takes, PR 120: `chord-map/record.js`, `api/takes.php`).

## The idea in one line

A lick is written once and plays **in all twelve keys**: you see it on the neck as numbered dots that light in time, read it as tab with rhythm and scale degrees under it, hear it over the band, and loop it slow until it's under your fingers.

## How a lick is stored

Key-free, so one lick works in every key and every shape:

- **Notes:** each note is a string, a fret distance from the root (so the shape moves with the key), a length (eighth, quarter, triplet, and so on) and an optional move (slide, hammer-on, pull-off, bend). Rests are notes with no string.
- **Over what:** the chord or progression it's played over, written in degrees (`ii7 V7 Imaj7`, `V7`, `m7`, `blues`), and how many bars. The band plays exactly that under the lick.
- **Tags:** kind (lick, arpeggio, enclosure, pattern), style (bebop, blues, modal, swing), level, and the shape it was written in (C, A, G, E, D box), so the map can show it in the box you're looking at.
- **Who:** In All Twelve (our starter set), a teacher, or a student (private to them).
- **Audio:** optional. One short clip from the teacher (an iPhone recording or a take recorded in the app). Clips play at their own key; the written lick still moves to any key.

Stored as JSON in a `licks` table (id, owner, visibility, title, body, audio_id). The starter set ships in `chord-map/licks.js`, like `songbook.js`, so it works logged out.

## Decided by Will (Dec 19)

- **Licks live in the Songs tab** ("the songs tab is the go-to for now"): a **Licks** button beside Song library. Teachers can assign one in **Lessons** with a Lick module. A few picks in the Practice tab can come later.
- Not yet answered, so built as recommended: tab with rhythm plus degrees (no staff), teachers write shared licks and students private ones (phase 2), no phrases named after recorded solos.

## As built (phase 1)

- `chord-map/licks.js`: 20 phrases written in C (notes as pitches with lengths, chords as Roman numerals). The PHP side reads ids and titles from it for the Lick module (`lick_titles()` in `app/lessons.php`).
- Songs > **Licks** opens the list (search, kind, style). A lick opens a player in place of the song panels: Play/Stop (space bar too), Loop, Tempo, Next key (up a 4th), and Degrees / Notes / Order on the neck. The neck shows the lick in the picked shape: the app fingers it again for each shape and key (cheapest path through the box, a fret either side allowed), a line joins the notes in order, the ringed note comes first, and the sounding note lights green. Tab below: chord names, frets, stems and beams (triplets marked 3), degrees under each note.
- Playback goes through the follow clock and the band (`follow.src='lick'`); the lick is the melody, played on the guitar sound (`gtr` flag in band.js), with the band on the lick's chords. Swing feel comes from the groove.
- Key is the app bar's key; Next key and a teacher's lesson change it and say so. Closing licks returns the song to its own key.
- Remembered (site rule) in `iat-licks-v1`: open or not, list or player, last lick, tempo per lick, loop, labels, filters. Reset settings clears it.
- Lessons: Lick module (lick, key, tempo, note); the student's **Open in Songs** opens it there in that key and tempo.
- Guitar map only; the button is hidden on bass and piano.
- Not built yet: the editor (write your own lick), teacher audio clips, Hear me play follow-along, Add to a chart, Practice tab picks.

## What the student sees (original sketch)

```
Practice tab
  [Tuner and metronome]  (folded, as now)
  [Drills]               (as now)
  [Licks and arpeggios]  <- new card: a list with filters (kind, style, over what, level), search, stars

Tap a lick:
  ┌──────────────────────────────────────────────────────────────┐
  │ "The ii-V bebop line"     ii-V-I in F   ▶ Play  ⟲ Loop  60%  │
  │ Key [F ▾]   Shape [E box ▾]   Show: degrees | notes | fingers │
  ├──────────────────────────────────────────────────────────────┤
  │  neck: numbered dots 1..n, a faint line joining them,         │
  │        each dot lights as it plays                            │
  ├──────────────────────────────────────────────────────────────┤
  │  tab with rhythm         Gm7        | C7        | Fmaj7      │
  │  degrees under it        R 3 5 7    | 9 7 5 3   | 3 ...      │
  ├──────────────────────────────────────────────────────────────┤
  │  ▶ Teacher's recording (0:12)     Next key ▸  (cycle of 4ths) │
  └──────────────────────────────────────────────────────────────┘
```

- **Play** plays the lick with the guitar sound over the band (the chords under it), with a one-bar count-in.
- **Loop** repeats it; the tempo slider slows it down without changing pitch.
- **Next key** moves it around the cycle of fourths, so a student practises it in all twelve.
- **Hear me play** (already on the map) can follow along: each note you play lights green when it matches the next note of the lick.
- **Add to a chart** drops the lick onto a bar of a Custom chart or song as its topline.
- Last lick, key, shape, tempo and loop are remembered (site rule); a "Back to the start" button resets them.

## What a teacher (or admin, or a student for their own) does

A **Write a lick** editor, opened from the Licks card (and as a **Lick** module in the lesson editor at `/lesson.php`, so a lick can sit in a student's lesson):

1. Pick what it's over (ii-V-I, V7, minor, blues...) and the key you think in.
2. Tap notes on the neck in order. Each tap adds a note; a length row (1/8, 1/4, triplet, dotted, rest) sets the next note's length. Undo and drag to fix.
3. Or type tab (`5:8 5:7 4:10 ...`), or play it with Hear me play on and the app writes the notes (rhythm snapped to the grid).
4. **Add a recording:** record right there (uses the one-mic helper), or upload a file. On iPhone that's Voice Memos > Share > Save to Files, then pick it here. m4a, mp3 or wav, up to 2 minutes.
5. Save as private, shared with my students, or (admin only) In All Twelve.

## The starter set (Claude writes these)

About 30 short phrases, all common vocabulary rather than anyone's recorded solo, so nothing to license:

- **Arpeggios:** 1-3-5-7 for maj7, m7, 7, m7♭5, dim7 in each box; 3-5-7-9 ("arpeggio from the 3rd"); guide-tone lines (3rds and 7ths) through a ii-V-I.
- **Bebop phrases:** enclosures of the 3rd and root, the bebop dominant scale run down from the root, "1-2-3-5" cells, the ♭9 resolution on V7, the classic ii-V-I lick everyone learns.
- **Blues:** the minor-third-to-major-third grab, turnaround lines.
- **Minor:** m7♭5-7♭9-m ii-V lines.

## Phases

1. **Library and player** (this PR's follow-up): starter set, Practice tab card, player with neck, tab, degrees, band, loop, slow-down, all twelve keys. Logged out works.
2. **Writing and audio:** the editor, teacher audio clips (upload or record), shared with my students, Lick module in lessons.
3. **Hear me play follow-along** and **Add to a chart**.

## Open questions for Will

1. **Where it lives.** Recommended: a Licks and arpeggios card in the Practice tab (no new tab; the phone tab bar is full). Other options: its own tab, or a drawer on the Map.
2. **Notation.** Recommended: tab with rhythm plus scale degrees (no staff), since the neck already shows where. Standard notation could come later.
3. **Who can write licks.** Recommended: teachers and admins for shared licks; students can write their own private ones.
4. **Phrases from famous solos** (a Charlie Parker line, say): leave out for now. Short phrases are usually fine, but naming them after a recording invites trouble; we teach the vocabulary instead.
