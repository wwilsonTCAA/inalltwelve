# Bass and piano: how players think, and how the map handles them

Started Dec 18, 2026 at Will's request: "start the bass and piano versions of the app, apply the same logic (where applicable) from guitar, the homepage is where the user picks the instrument." This file records the research, what shipped in the first pass, and what's next.

## Where they live

- One app, three instruments: `/chord-map/?i=guitar`, `?i=bass`, `?i=piano`. The last one used is remembered (`iat-inst` in localStorage), so a bare `/chord-map/` opens it.
- The homepage hero is the instrument picker: three buttons plus three cards (guitar, bass, piano), each opening its map. Settings in the app also has an Instrument switch.
- Each instrument keeps its own saved view (key, box, sound...) under its own storage key. Saved progressions are shared, since they're stored as numerals.
- Guitar is unchanged (checked: every grip in 45 key/mode/tier/shape combinations matches the previous version).

## Research: how bass players organize the neck

What bass teachers and players actually use, roughly in order of how common it is:

1. **Root-anchored interval shapes.** A bass is tuned in 4ths all the way (E A D G), with no B-string kink, so every interval is one shape anywhere: octave two strings up and two frets up, 5th one string up and two frets up, major 3rd one string up and one fret down, 4th straight across. Most methods start here: find the root, then build the chord from shapes around it. ([Moises](https://moises.ai/blog/tips/bass-fretboard-logic), [No Treble](https://www.notreble.com/?p=105065))
2. **Positions named by root, string and finger.** One finger per fret over a four-fret span, and a pattern is named by where the root sits: "root on the E string, 2nd finger", "root on the A string, 4th finger". ([Yamaha](https://hub.yamaha.com/guitars/bass/bass-fingering-101), [No Treble](https://www.notreble.com/buzz/2025/01/08/secrets-to-bass-fretting-hand-technique-why-you-shouldnt-always-rely-on-a-four-fret-span/))
3. **Arpeggios, not chord grips.** Bass plays chords one note at a time: R 3 5 (7) shapes inside a position.
4. **Target notes and approach notes.** Chord tones land on strong beats (root on 1, 3rd or 5th on 3); the beat before a chord change approaches the next root a half step above or below, or from its 5th. That's the core of walking bass. ([Premier Guitar](https://www.premierguitar.com/articles/24996-on-bass-its-all-in-the-approach), [Yamaha](https://hub.yamaha.com/guitars/bass/how-to-construct-walking-basslines))
5. **Inversions matter more than on guitar.** The bass note decides the chord's inversion for the whole band (C/E), so "which chord tone is lowest" is a real choice, not a fallback.

**Does CAGED fit?** Partly. The five regions still tile the neck the same way (bass is the guitar's four low strings), so the boxes line up with a guitarist's. But the open-chord names mean little on four strings (the D shape becomes x002), and bass players don't think in them. ([Guitar Noise forum](https://www.guitarnoise.com/community/bass-players-discussion/bass-caged/)) So the map keeps the five regions and renames them the bass way.

## Research: piano

Pianists don't have positions on a neck. Their equivalents are **inversions** (which chord tone is on the bottom) and **voice leading** (move each chord to the nearest inversion so the hand barely moves). Jazz adds **shell voicings** (left hand R 3 7 or R 7 3) and **rootless A/B voicings** (3 5 7 9 and 7 9 3 5) when a bassist covers the root. ([Berklee](https://online.berklee.edu/takenote/basic-piano-voicing-techniques/), [Piano With Jonny](https://pianowithjonny.com/piano-lessons/rootless-voicings/))

## What shipped in the first pass

### Bass (four strings, E A D G)

- **Five boxes named by the root**: `E2` = the key's root on the E string under the 2nd finger. In C major they are A4, A2, E4, E2, D2 up the neck; in minor the labels follow the minor tonic. Same colors and regions as the guitar's C A G E D.
- **Cards are arpeggio shapes**: one note per string, root lowest when the box allows, otherwise flagged as an inversion. Play walks the notes up one at a time.
- **Targets** works unchanged across the whole neck (chord tones filled, color notes as rings).
- Sound: the band's upright bass samples (`sounds/bass.json`), or Built-in.
- In the band, "Your bass" plays the shape's lowest note in the comping rhythm.
- Lesson voicings are guitar-only and hidden.

**Songs on bass (Dec 18, second pass).** Will: "on the songs section select the box from the fretboard and have the instrument in the song play in that box… show what notes are being played when they are being played, see and hear them, and change where they are played." On the bass map the band's bass line is written only from notes inside the chord's box (one fret either side, so chromatic approaches fit; open strings in a box at the nut). Each note lights up on the neck when it sounds (newest big, last three fading) with a caption: note, interval against the chord (or "passing or approach note") and string/fret. Switching the box, or one chord's box on its card, moves the line from the next bar. The "Your bass" strum channel is hidden on the bass map since the band's bass is the player's part. Guitar and piano already play the grip or inversion picked in the selected shape or zone through the "Guitar" / "Your piano" channel.

**Naming the idea (Dec 18, third pass).** Will: a note under the neck naming the concept the bass is using ("Ostinato 1, 3, 5", "Follows root", "Targets color notes on X beat") so players can label it and recognize it later. While the band plays, a line under the neck names the groove's bass idea (Walking bass, Two-feel, Root–fifth–octave, Funk riff (ostinato), Bossa root–fifth, One-drop) in a sentence, and each bass note says its beat and why it's there (Root, Chord tone, Passing tone, Chromatic approach above/below the next root, Dominant approach from its 5th, Pickup, Octave). On the guitar and keyboard maps the line names your instrument's comping (Four to the bar, Skank, Bossa comping…) plus the band bass idea. Texts live in `IDEAS` in `band.js` and `whyText()` in `app.html`. Will found a per-note caption changed too fast to read, so the per-note reasons now sit in a bar strip: the band hands each bar's bass line over before it plays (`onBassBar`), and the page lays it out as one card per note (beat, note + interval, job, short explanation, string and fret), changing once a bar with the sounding note lit. Larger text, full width; it sits under the neck in every view, including side by side.

### Piano

- **A keyboard** (C2 to C6) instead of a neck, in every view: zone, whole keyboard, side by side, Targets, cards, progression and song charts.
- **Three hand zones instead of five boxes**, named for how the key's I chord sits in each: Root, 1st inv, 2nd inv, around middle C. Every other chord takes the inversion closest to that zone (voice leading), the keyboard's version of staying in one box.
- **Voicings are inversions**, closest first; cards name the inversion and spell the notes (A♯ in F♯, not B♭). Chords with more than four tones drop the 5th first, then other optional notes, so every voicing fits one hand.
- Sound: the band's piano samples (`sounds/piano.json`), or Built-in.

### Under the hood

`chord-map/app.html` gained an `INST` constant. Bass changes the tuning to four strings (the string count is now `NS` everywhere instead of a literal 6). Piano reuses the same engine with every "string" tuned to 0, so a voicing's "frets" are MIDI notes and playback, band and chart code work unchanged; only the drawing (`drawKeys`, `keysDg`) and voicing choice (`pianoPositions`, `pianoVoicings`) are new.

## Next steps (proposed)

1. **Approach notes on bass Targets**: show the half step above and below the next chord's root, and its 5th, so walking lines are visible.
2. **Bass: more than one note per string** in a box (full arpeggio fingering through the position), and a 5-string (low B) option.
3. **Piano: shell and rootless voicings** (left-hand shells, A/B rootless) as a voicing set beside inversions, and two-hand view (left hand root, right hand voicing).
4. **Mute the band's bass automatically** on the bass map so the player covers it (one tap now).
5. **Voice commands**: "E2 box", "root position zone".
6. Homepage hero art for bass and piano still uses the older illustrations.

## Open questions for Will

- Bass box names: keep `E2`-style (root string + finger), or number them 1 to 5 up the neck?
- Piano: are three zones around middle C right, or do you want a left-hand zone too?
- Should the bass map mute the band's bass by default?
