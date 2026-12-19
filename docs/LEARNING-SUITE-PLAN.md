# Learning suite

Written Dec 19, 2026, from Will's ideas for a learning side of In All Twelve that a college music theory student could lean on. Roadmap item 18 in `docs/ROADMAP.md`. **Status: plan only (Dec 19), Will's answers in. Nothing built.**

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

**Decided (Will, Dec 19): no per-question API cost.** Answers come from a knowledge base Claude writes ahead of time; see "Will's answers" below. A live Claude fallback (Haiku, well under a tenth of a cent a question) stays possible but off.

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

Each page: a short explanation, examples that play and show on the instrument, a "Try it" link into a drill or ear training set, and a glossary. Pages are written by Claude, checked by Claude against reliable sources, and proofread by one or more instructors before they're published (each page carries "Checked" like the songbook tunes).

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
   - plus a grade out of 100 (100 is perfect)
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
4. **Ask a question,** answering from the knowledge base Claude writes (no API cost per question), once there are guide pages. Size M.
5. **Notation and scores,** then part-writing checks. Size L.
6. Competition boards, once enough people use timing grades.

## Will's answers (Dec 19)

1. **No Claude API cost in production, if we can avoid it.** Ask a question changes: Claude is used while we build, not while people use the app. Claude writes a **theory knowledge base** (the guide pages plus a large set of questions and answers, each tied to a page and a "Show me" example). The app answers from that on the device or with our own PHP search: match the question to the closest stored answers (keywords and music-word rules like the voice commands, then small on-device embeddings if needed), show the answer and the page. Questions it can't match are logged without names, and Claude writes answers for the common ones in the next update. A live Claude fallback stays off unless Will turns it on.
2. **Checking pages:** Claude checks each page against reliable sources on the internet (open textbooks, university course pages, reference works) and lists them in the page's notes; then one or more instructors **proofread** it. Instructors are proofreaders only, not co-authors.
3. **Free or members:** still to decide, per part. For 12 Tracks Will wants a **valuable free service**; he'll use it with his friends first.
4. **How the app talks:** the player chooses: **captions, a spoken voice, or both**, in Settings (and by voice: "talk to me", "captions only"). Remembered (site rule).
5. **Timing grade:** a score out of **100**, 100 being perfect, with accuracy, steadiness and feel shown under it.
6. **The name** (asked because Will doesn't want "quiz"): suggested **Ear training**, with each set called a **step** ("Step 3: seventh chords"). Waiting on Will's OK.
7. **Leaderboards:** Will is undecided on a public board; the point is that **students compete against themselves** and see that practice works. So first: personal bests, a progress line per exercise over weeks ("your timing went from 71 to 88 since November"), and a short note when you beat your best. Any public board later, if at all.

## Open questions for Will

1. Which parts of In All Twelve's learning suite are free, and which are for members? (12 Tracks: mostly free.)
2. OK to call it "Ear training", with steps?
