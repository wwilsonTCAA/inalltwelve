# Learning suite

Written Dec 19, 2026, from Will's ideas for a learning side of In All Twelve that a college music theory student could lean on. Roadmap item 18 in `docs/ROADMAP.md`. **Status: plan only (Dec 19). Nothing built.**

## Will's ask (Dec 19)

1. **A guided lesson and practice walk-through for students, starting with ear training.** The app plays a chord, like a teacher at a piano or guitar, then listens. The student answers out loud ("dominant", "minor seven") and the app says whether they got it, then moves on. It should feel as conversational as possible. A series of these makes a course, but Will doesn't want them called quizzes.
2. **Ask a music theory question** and have the app answer.
3. **A music theory resource guide,** laid out like a digital textbook, covering the basics and usable at a collegiate level.
4. **Write and keep music notation and scores,** for the same college-level use.
5. **Timing grades.** A player records a phrase to a click and gets a grade on how close to the click they played. The central idea: whenever someone records themselves in the app, doing an exercise or playing a song, the app can judge their time feel and grade it. A competition or performance side could come from this.
6. **Tie 12 Tracks into the learning suite.** The recorder (roadmap item 16) and its features should feed into it.

## What we already have to build on

| Need | Already live | Where |
|---|---|---|
| Play a chord or interval and ask what it is | Hear the chord, Hear the interval drills (Practice tab), misses asked first next round | `FEATURE-ROADMAP.md` competitor feature 6, `iat-drills-v1` |
| Listen for spoken words | Voice button, "Hey 12", the command rules, no AI step | `VOICE-PLAN.md`, roadmap item 10 |
| Hear pitches through the mic | YIN pitch detector (Sing it, Hear me play, Play or sing it in) | `chord-map/listen.js`, `LICKS-PLAN.md` |
| Draw notation | Phrases notation view: treble clef, key signatures, beams, triplets, rests | `chord-map/licks.js`, `LICKS-PLAN.md` |
| Record over a click or band, lined up to the sample | 2 ms marker plus browser latency, Line up slider | `RECORDER-PLAN.md`, `RECORDING-PLAN.md` |
| Send text to Claude | Chart from a photo (Claude Haiku, key on the server) | `CHART-PHOTO-PLAN.md` |
| Teachers see a student's work | Lessons, practice history, shared takes | `INSTRUCTOR-PLAN.md` |

So the first two parts are mostly new screens on top of working pieces.

## Where it lives

The placement rules in `docs/FEATURE-ROADMAP.md` hold: no sixth tab, the app bar stays one line.

- **Ear training walk-through and timing grades:** the **Practice** tab, as a "Path" at the top (where you are, Continue) above the existing drill cards.
- **Theory guide, Ask a question, and My scores:** one new screen, **`/theory/`**, like `/recorder/`: a book on the left (chapters), the page in the middle, and an Ask box. Reached from Help in the map, a homepage card, and voice ("open the theory guide", "explain secondary dominants"). Guide pages are plain pages that search engines can read, which also brings people in.
- **Lessons:** a teacher can drop a guide page, an ear training set, a score or a timing exercise into a student's Lessons as a module.

## Part 1: Ear training walk-through ("Ear training with a teacher")

How a turn goes:

1. The app says (caption, and spoken if the student turns the voice on) "Here's a chord" and plays it on piano or guitar.
2. The mic opens **after** the chord stops, so the app doesn't hear itself. A soft ring shows it's listening.
3. The student says "dominant", "dominant seven", "minor", "half diminished". The app also takes "play it again", "slower", "arpeggiate it", "what was it?" and "skip".
4. The app answers: "Yes, dominant seven" and moves on; or "Not quite, listen again", replays, and after a second miss names it, shows it on the neck or keyboard, and plays it next to what the student said so they hear the difference.
5. Every few turns it says how it's going, and at the end of a set it says what to work on and what's next.

Speaking back uses the browser's built-in voice (`speechSynthesis`): free, on the device, no AI. Voice talk-back was "later" in the voice plan; this is where it starts. Tapping an answer button always works too, for a quiet room or a browser without speech recognition (Firefox).

**The path.** Sets in order, each unlocked by getting most of the last one right, each remembered (site rule):

1. Intervals, ascending, then descending, then together
2. Major and minor triads, then diminished and augmented
3. Seventh chords: major 7, dominant 7, minor 7, half diminished, diminished 7
4. Inversions
5. Scales and modes
6. Cadences and short progressions in Roman numerals (I IV V I, ii V I)
7. Melodic dictation (hear a short line, sing or play it back: the Play or sing it in listener)
8. Extended and altered chords (9, 11, 13, b9, #11) for jazz students

Naming: the path is "Ear training", a set is a "set" or "session", never a quiz. Scores show as "8 of 10" and a ring per set, not grades.

**Words it understands:** each answer has a list of ways to say it ("dom seven", "dominant", "seven", "the V chord"), checked by the same rules as voice commands, with misses logged to `/admin/voice.php` so we can add phrases people really use.

## Part 2: Ask a music theory question

A box (typed or spoken) on `/theory/` and in the Ask sheet: "What's a tritone substitution?", "Why is the V chord in minor major?". The answer is short, plain, and points to the guide page that covers it, with a **Show me** button that puts the example on the neck or keyboard and plays it.

This needs an AI step, so it's a paid API call. Recommended: **Claude Haiku**, answering from our own guide pages (the relevant pages are sent with the question, so answers match the textbook and stay on music). A question with a guide page attached is roughly 3,000 tokens in and 400 out; at the Haiku price in `CHART-PHOTO-PLAN.md` that is well under a tenth of a cent a question. Limits: members only (or a few free a day), a daily cap per account, questions logged without names so we can add missing guide pages. Nothing personal is sent; the privacy page gets a line.

Will said Dec 18 he'd rather not pay for API calls yet, but a key is now set for chart photos. His call; see open questions.

## Part 3: The theory guide (the digital textbook)

Written for a first- and second-year college theory sequence, with jazz and contemporary harmony alongside, and every example playable on the neck, bass or keyboard in all twelve keys.

Proposed chapters:

1. **Fundamentals:** pitch, notes on the staff and the neck, clefs, rhythm and meter, key signatures, scales, intervals, triads and seventh chords
2. **Diatonic harmony:** Roman numerals, figured bass, harmonic function, cadences, phrase and period
3. **Voice leading:** four-part writing rules, part writing in SATB, non-chord tones, six-four chords
4. **Counterpoint:** species counterpoint, first to fifth
5. **Chromatic harmony:** secondary dominants and leading-tone chords, modulation, mode mixture, Neapolitan, augmented sixths
6. **Form:** sentence, period, binary, ternary, sonata, rondo, the blues and the 32-bar song
7. **Jazz and contemporary harmony:** chord symbols, extensions, ii V I, tritone substitution, modal harmony, reharmonisation, chord scales
8. **Twentieth-century and post-tonal:** set theory, twelve-tone rows, modes of limited transposition

Each page: a short explanation, examples that play and show on the instrument, a "Try it" link into a drill or ear training set, and a glossary. Pages are written by Claude and checked by Will or a theory teacher before they're published (each page carries "Checked" like the songbook tunes).

**Sources and licence.** Pages are our own writing. *Open Music Theory* (an open textbook under a Creative Commons licence) is a good reference for scope and order; if we ever adapt its text rather than write our own, we follow its licence terms (credit, same licence for that page). We don't copy from commercial textbooks such as Kostka and Payne or Aldwell and Schachter.

## Part 4: Notation and scores ("My scores")

- **Write:** click or tap a note onto a staff, or type it (letter names and numbers for duration, like the common notation programs), or play or sing it in through the mic, or play it on the neck or keyboard. Treble, bass, alto and tenor clefs; the grand staff; up to four voices (for SATB part writing).
- **Hear:** play it back with the app's sounds, at any tempo, with a click.
- **Check:** for part-writing exercises, mark parallel fifths and octaves, voice crossing, spacing, range and unresolved tendency tones. This is the college feature most apps don't have.
- **Keep:** scores saved to the account (and on the device until signed in), in folders, sharable with a teacher, who can write a comment on a bar.
- **Out and in:** print or PDF, MIDI, and MusicXML so a score opens in MuseScore, Finale, Sibelius or Dorico.

Drawing: the Phrases notation code is ours and handles one treble staff. For grand staves, four voices and every clef, recommended: **VexFlow** (an open-source notation drawing library under the MIT licence, free to use in a paid product), loaded like our other scripts with no build step. Phrases can move onto it later so there's one notation look.

## Part 5: Timing grades

How a take is graded:

1. The player picks an exercise (a phrase, a rhythm, a scale, a song), a tempo and a count-in, and records over the click, the band, or a 12 Tracks tape.
2. The app finds each note's start in the take (onset detection), corrected by the same lining-up marker the recorder uses, so the browser's delay doesn't count against the player.
3. Each note is matched to where it should fall on the grid (or the written rhythm of the phrase).
4. The result shows each note as a dot ahead of or behind its beat, and three numbers:
   - **Accuracy:** how close, on average, in milliseconds
   - **Steadiness:** how much that wanders (a steady player who sits behind the beat on purpose should score well here)
   - **Feel:** ahead, on top or laid back, and the swing ratio for swung eighths
   - plus a grade (a score out of 100, with a letter on top only if Will wants one)
5. Tempo drift shows as a line over the take (rushing in bar 7, dragging into the bridge).

Pitch accuracy (right notes) can come later from the same YIN listener; time first, since that is the ask.

**Competition and performance.** Weekly challenges (same phrase, same tempo, everyone), a personal best per exercise, and a board per challenge. Only the score is sent, never the audio, so the board doesn't store anyone's playing; a teacher can ask for the take itself through shared takes (roadmap item 15). Boards are open to cheating (quantised audio fed in), so they count only takes recorded live in the app with the marker present, and stay friendly rather than prize-based.

## Part 6: 12 Tracks in the learning suite

- **Grade any tape:** in 12 Tracks, a "Check my time" button on a track grades it against the tape's click. Free and on the device, so it stays a reason to download 12 Tracks, with "want lessons and exercises? In All Twelve" next to it.
- **Practice tapes:** an exercise or ear training set can open as a 12 Tracks tape with the click or band on track 1, so a student records several passes and keeps the best.
- **Send to a teacher:** a graded take goes to the teacher with its grade, like shared takes.
- **Sing it back:** melodic dictation answers can be recorded and kept on a track.
- One audio engine: the recorder's lining-up and the band's timing stay shared code, so a grade means the same thing everywhere.

## Recommended build order

1. **Ear training walk-through,** sets 1 to 3 (reuses the drills, voice and sounds; no cost to run). Size M.
2. **Timing grades** in Practice and in 12 Tracks. Size M to L.
3. **Theory guide,** chapters 1 and 2 first, so Ask has something to answer from. Size L, mostly writing and Will's checking.
4. **Ask a question,** once there are guide pages and Will OKs the cost. Size S to M.
5. **Notation and scores,** then part-writing checks. Size L.
6. Competition boards, once enough people use timing grades.

## Open questions for Will

1. **Ask a question costs a little per question** (well under a tenth of a cent with Claude Haiku). OK to use the same API key as chart photos, members only with a daily cap?
2. **Who checks the guide pages?** You, a theory teacher you know, or both? Pages stay unpublished until checked.
3. **Free or members:** which parts stay free? Suggested: ear training sets 1 and 2, the first guide chapter and 12 Tracks' "Check my time" free; the rest members.
4. **Talking back:** OK for the app to speak with the browser's built-in voice (it varies by device and can sound robotic), or captions only until we have better voices?
5. **Grades:** a score out of 100, letters (A to F), or no single grade, just accuracy, steadiness and feel?
6. **What should the walk-through be called** in the app? Suggestions: "Ear training", "Train your ear", "Listening path".
7. **Boards:** public with display names, among a teacher's students only, or personal bests only?
