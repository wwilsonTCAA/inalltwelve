# iReal Pro import and playback: plan

Written Dec 18, 2026. Roadmap item 7 in `docs/ROADMAP.md`.

## Status (Dec 18, 2026)

Built and live in the chord map's Songs view:

- **Import** (`chord-map/ireal.js`): paste `irealb://` / `irealbook://` links or open an iReal HTML export. Songs and playlists are saved on the device (`localStorage`, key `iat-my-songs-v1`) under My songs. Repeats, endings, `x`/`r` repeats, D.C./D.S., codas, Fine, time signatures and several chords per bar are handled; tested against 226 real charts. Members only once logins are required; the map is open to everyone for now (Will, Dec 18).
- **Band** (`chord-map/band.js`): drums, walking bass and piano comping generated from the chords, scheduled on the audio clock with a lookahead scheduler; the follow-along clock runs on the same clock. Grooves: Swing, Two-feel, Ballad, Jazz waltz, Bossa, Even 8ths, Funk, Reggae (one drop, added Dec 18), picked from the iReal style name and changeable per song. Per-instrument volume and mute. Works for built-in songs too.
- **Band on the Progression chart** (Dec 18): Play chart runs through the same follow clock and band (`followStart('prog')`), with a groove picker, count-in, and a band of drums, bass, piano, guitar (strums the grip picked for each chord) and topline. Named sections (a chord's `part` starts a section on a fresh bar; crashes land on section starts). Topline grid: scale degree x beat/8th notes, stored as `prog.melody` [{b,d,o,l}] and played on the piano samples. Sections, groove and topline save with the progression. Later the same night: topline strip above each bar (PR 36); the big grid became a "Topline editor" drawer above the chart, shown when the Topline instrument is on; topline sounds (piano, jazz guitar, nylon, synth lead, soft flute, vibes; the last three are oscillators); topline slider to 250%; Cmd+Z / Shift+Cmd+Z undo for the progression (JSON snapshots of `state.prog`); space bar starts/stops Songs and Play chart. band.js `?v=4`.
- **Sounds:** drums from Big Rusty Drums (Karoryfer, CC0) in `sounds/drums.json` (11 kit pieces, 2 to 3 velocity layers, 2 round robins); upright bass and piano from FluidR3 GM (CC BY 3.0) in `sounds/bass.json` and `sounds/piano.json`. Superior Drummer and Kontakt sounds are not used (their licenses forbid shipping them in an app).

Dec 18, later: lead-sheet chart (chord name and grip in every bar, first-fret number, map colors and labels on the dots), per-chord shape picker on the song cards (`state.sbox`), drum-kit mixer (kick, snare, hi-hat, ride, crash) with quieter cymbals, more bass and piano headroom (sliders to 150%), and one-step import: Paste from iReal Pro button (reads the clipboard), ⌘V anywhere on the Songs tab, and drag-and-drop of an HTML export.

Next: more grooves (samba, Afro 12/8, gypsy, shuffle, country), Rhodes/organ/guitar comping, saving My songs to the member's account (MySQL), drum fills and endings, Web MIDI out.


## Goal

A member loads their own iReal Pro songs into the chord map and plays them with a backing band (drums, bass, piano and other comping instruments). While the band plays, every visual tool follows along: the neck, the CAGED box, target and color notes, the chord cards and the bar chart. The same engine later runs in the installable app.

## What iReal Pro gives us

### Song links

iReal Pro shares songs as `irealb://` links (one song or a whole playlist) and as an HTML page full of those links ("Share > HTML"). Older links use `irealbook://` with an unscrambled chord string. We read all three.

An `irealb://` link is percent-encoded text with fields split by `=`:

| # | Field | Example |
|---|-------|---------|
| 0 | Title | `Reunion Blues` |
| 1 | Composer (last name first) | `Jackson Milt` |
| 2 | (unused) | |
| 3 | Style | `Even 8ths`, `Medium Swing`, `Bossa Nova`, `Ballad` |
| 4 | Key | `Bb`, `C-` (minor) |
| 5 | Transpose | usually empty |
| 6 | Chart | starts with `1r34LbKcu7`, then scrambled |
| 7 | Comp style override | e.g. `Jazz-Swing Two`, often empty |
| 8 | Tempo (bpm), 0 = style default | `0` |
| 9 | Repeats of the whole form | `0` |

A playlist is several songs joined with `===`, and the playlist name comes last.

The chart is scrambled in 50-character blocks (every block except a short tail is permuted by swapping fixed index ranges). We checked this against the Reunion Blues link already in `chord-map/app.html`: unscrambling gives

```
*i[T44Bb7XyQ|xXyQ|... ]*A[Bb7XyQ|xXyQ|xXyQ|xXyQ|Eb7XyQ|xXyQ|Bb7XyQ|xXyQ|F7XyQ|Eb7XyQ|Bb7XyQ|xXyQZ
```

Tokens we must handle:

- **Sections and bars:** `*A` `*B` `*C` `*D` `*V` (verse) `*i` (intro) section marks; `|` bar line; `[` `]` double bars; `{` `}` repeats; `Z` final bar; `N1` `N2` `N3` endings.
- **Time:** `T44`, `T34`, `T54`, `T68`, `T12` (12/8), and others, set at a bar.
- **Chords:** root `A`–`G` with `b`/`#`, a quality (`^7` maj7, `-7` m7, `h7` half-diminished, `o7` diminished, `7b9`, `7alt`, `sus`, `6`, `^9`, `-^7`, `add9`...), an optional slash bass (`/G`), and an alternate chord in parentheses `(Db7)` shown small above.
- **Repeats and fillers:** `x` repeat the last bar, `r` repeat the last two bars, `n` no chord, `p` slash (the previous chord continues for a beat), `W` invisible root, `s`/`l` small or large chords, spaces and `,` set how beats split between chords in a bar.
- **Navigation:** `S` segno, `Q` coda, `f` fermata, `U` end, `<text>` comments, including `<D.C. al Coda>`, `<D.S. al Fine>`, `<Fine>` and `<3x>`.
- **Spacing junk:** `XyQ`, `LZ`, `Kcl`, `Y` are layout filler for the grid and get stripped or translated before parsing.

Chords per bar follow the 4-cell grid iReal draws: one chord fills the bar, two split it in half, and so on, with `p` and spaces shifting the split. We store each chord with its length in beats.

### Styles and instruments

iReal Pro ships about 50 styles (Swing, Bossa Nova, Blues, Funk, Rock, Bluegrass, Reggae, Latin, Gypsy Jazz, Country and more) plus about 40 paid add-on styles. Each style can use acoustic or electric piano, Rhodes, guitars, upright or electric bass, drums, vibraphone and organ ([App Store listing](https://apps.apple.com/us/app/298206806)). It exports charts as PDF and MusicXML and backing tracks as audio and MIDI.

We will not copy iReal's grooves or sounds. We build our own grooves, named in our own words, and map each iReal style name to the nearest one we have.

## Existing pieces in the chord map

- **Songs view** (`SONGS` in `chord-map/app.html`): hand-written changes-only charts stored as numerals (`deg`, `acc`, `q`, `color`), so they transpose. Bars hold one chord index each. Sections, forms and links to iReal already exist.
- **Follow along**: a beat clock (`followStart` / `followTick`) driven by `performance.now()` and `setInterval`, walking the bars and moving the neck. It assumes 4/4 and one chord per bar.
- **Progression chart**: chords already carry a length in beats.
- **Audio**: one `AudioContext`, recorded guitar notes from the FluidR3 SoundFont (CC BY 3.0) shipped as `sounds/*.json`, one sample per pitch, plus a synthesized fallback. Timing uses `setTimeout`.

These change as follows:

1. Bars become lists of chords with beat lengths, and songs get a time signature. Built-in songs keep working by treating one chord per bar as a full bar.
2. The beat clock moves to the audio clock (`AudioContext.currentTime`) with a lookahead scheduler, so the band and the visuals cannot drift apart. Visuals read the audio clock on each animation frame.
3. Chord symbols from iReal are converted to our numeral model against the song's key. Qualities we lack (`7alt`, `7#11`, `13b9`, slash chords and so on) get added to `COLORS` or fall back to the nearest family member, with the written symbol kept for display.

## Proposed design

### 1. Import (no sound yet)

- **Ways in:** paste a link, open an iReal HTML export, or drop a text file. Also a "Paste from clipboard" button. In the app (later) a share-sheet target. Browsers can't register `irealb://` as a handler (only `web+` schemes), and the app should not claim it either, because that would fight iReal Pro itself.
- **Parser:** our own small module (`chord-map/ireal.js` or inline in `app.html`), written from the format above. `ireal-reader` (MIT) is a reference we may adapt with credit. `ireal-musicxml` and `musicxml-player` are GPL-3.0, so we read them but don't copy their code into the site.
- **Song model** (stored as JSON):

  ```
  { id, title, composer, style, key, mode, time:[4,4], bpm,
    source:{ kind:'ireal', link },
    sections:[{ mark:'A', bars:[{ chords:[{ sym:'Bb7', beats:4, deg, acc, q, color, bass, alt }],
                                  ending, segno, coda, fermata, text }] }],
    order:[...] }   // playback order after repeats, endings, D.C./D.S. and codas are unrolled
  ```

  We keep both the written chart (for the grid) and the unrolled playback order (for the clock), so the highlight can show "second time through, ending 2".

- **Who can import:** members only (Will, Dec 18). Built-in songs stay visible to everyone the chord map is open to.
- **Where songs live:** first in `localStorage` on the device. Then a `songs` table in MySQL keyed to the member (`app/schema.sql`), saved through a small PHP endpoint, so a member's library follows them across devices and into the app. Playlists import as a list.
- **Songs view:** a "My songs" list above the built-in ones, search across both, rename, delete, change key and tempo, and pick a groove.

This step alone is useful: imported songs work with today's follow-along mode while iReal Pro plays the band.

### 2. The band engine

We generate the backing in the browser from the chords. Nothing is pre-recorded per song.

- **Scheduler:** a lookahead loop (wakes about every 25 ms, schedules notes up to about 120 ms ahead on the audio clock). Swing feel is a per-groove offset on off-beats that follows tempo.
- **Grooves:** each groove is data, not code: a drum pattern per bar (with fills every 4 or 8 bars and at section ends), a bass rule, and a comping rule. First three: **Medium swing** (two-feel for heads, walking four), **Bossa**, **Even 8ths / rock-pop**. Then ballad, waltz, shuffle, funk, samba/Latin, Afro 12/8, gypsy jazz, country and bluegrass. Goal (Will, Dec 18): cover as many of iReal Pro's styles as we can, each mapped by its iReal style name.
- **Bass:** a walking-line generator: chord root on beat 1, chord tones and scale notes in between, chromatic or scale approach into the next root, kept inside the upright's range. Two-feel and Latin patterns for other grooves.
- **Comping:** piano or guitar voicings (shells, rootless A/B voicings) with rhythm patterns per groove and voice leading between chords. The guitar comp reuses our own CAGED voicings, so the band can play exactly the grip shown on the neck.
- **Mixer:** per-instrument volume and mute, so a member can mute the comping and play it themselves, or mute the bass to practice walking lines (useful for the bass tools later).
- **Practice controls:** tempo, transpose, count-in, loop a section or a range of bars, and a tempo trainer that speeds up each chorus.
- **Visual sync:** each bar change fires the same focus change `followTick` does now, so the neck, targets and cards move with the music, and the "next chord in N bars" line keeps working.

### 3. Sounds

Each instrument needs a set of samples played by note number. Two formats work in the browser:

- **Per-note samples we ship ourselves**, like today's `sounds/*.json`: small, simple, no library. Best for a few instruments.
- **A SoundFont (SF2/SF3) played by `spessasynth_lib`** ([Apache-2.0](https://github.com/spessasus/spessasynth_lib)): one file holds every instrument with velocity layers and loops, played in an AudioWorklet thread. Best once we have drums, bass, piano, organ, vibes and more.

Recommendation: per-note samples for the first band (drum kit, upright bass, piano), then move to SF3 via spessasynth if the instrument list grows.

**Will's instruments (answered Dec 18):** drums are Superior Drummer 3 (Toontrack); other instruments are Kontakt libraries. Will can export single-hit WAV files from both.

The licenses don't let us ship those WAVs to members:

- [Toontrack's master EULA](https://www.toontrack.com/app/uploads/pdf/Toontrack_Music_AB_-_Master_EULA.pdf) (section 6) allows use only "in the context of musical arrangements, recordings of arrangements and live performances". It forbids extracting "any single preset, sound or MIDI file" and using any sound from a product "in any software, program or app", unless Toontrack gives express written permission.
- [Native Instruments](https://support.native-instruments.com/hc/en-us/articles/210264205-Can-I-Use-Native-Instruments-Sounds-for-Commercial-Music-Production-) allows commercial music production but forbids building sound libraries from its sounds and any re-distribution of them. Third-party Kontakt libraries have their own EULAs, usually similar.

A web or phone app downloads every sample to every member, which is exactly that kind of distribution. So the sound plan is:

1. **Ship freely licensed sounds first** (FluidR3 GM, CC BY 3.0, already used for the guitars; GeneralUser GS, permissive, check terms before shipping; other openly licensed multisampled kits we vet one by one). The band works with these from day one.
2. **Ask Toontrack and the Kontakt library makers for written permission** to use exported one-shots inside In All Twelve. Toontrack's EULA names this as possible. If they say yes, the exported WAVs drop straight into the same engine.
3. **Record our own.** Sounds Will records himself from real instruments (his own drums, bass, piano) belong to him and can ship.
4. **Use Will's libraries to design the grooves.** Writing and auditioning drum and comping patterns in his DAW with Superior Drummer and Kontakt is ordinary music-making. The patterns (as MIDI-like data we write) are ours; only the sounds have to come from a source we may ship.

Will has also built his own DAW with MIDI and offered design notes (`.md` files) for the audio engine. Those go in `docs/audio-engine/` and shape step 2 below.

A second option for anyone with gear: **Web MIDI output**. On desktop Chrome and Edge the band can send MIDI to the member's own synths or DAW instead of playing our samples, so a member who owns Superior Drummer or Kontakt hears the band through their own licensed copy. Not available on iPhone or iPad Safari.

### 4. The app

The same engine runs inside the planned installable web app and Capacitor wrapper. Things to plan for:

- Cache sounds and songs for offline use (service worker in the web app, bundled files in the native app).
- iOS mutes Web Audio when the silent switch is on unless the app sets its audio session to playback; the Capacitor wrap needs a small plugin for that and for playing with the screen locked.
- Keep the screen awake while playing (the Wake Lock call already exists).

## Licensing and naming

- **Reading the format:** parsing files members already own, for interoperability, is fine in our view. The format has been documented and parsed openly for over a decade by many open-source projects. This is not legal advice; a short check with a lawyer before a public launch of the feature is cheap.
- **Name:** we say "Import from iReal Pro" descriptively, never use their logo, and add "iReal Pro is a trademark of its owner; In All Twelve is not affiliated with it" in the about text.
- **Songs:** chord progressions generally aren't copyrightable (iReal Pro's own forum staff say the same), but we don't bulk-import iReal's forum playlists as built-in content. Members bring their own songs. Built-in songs stay ones we write ourselves.
- **Sounds and grooves:** ours, or from libraries whose licenses allow it. iReal Pro allows its exported audio backing tracks to be used for any purpose with credit ([forum thread](https://forums.irealpro.com/goto/post?id=64836)), but we don't build on their audio or MIDI exports.
- **Code:** no GPL code in the site (`ireal-musicxml`, `musicxml-player`, MMA). MIT and Apache-2.0 libraries are fine with credit in the about text.

## Build phases

1. **Import and display.** Parser, chord-symbol converter, multi-chord bars and time signatures, repeat and navigation unrolling, "My songs" on the device. Follow-along works with imported songs. Test against a few dozen real charts (Will's own playlists are ideal).
2. **Audio clock.** Move follow-along and progression playback to the lookahead scheduler on the audio clock. Add count-in and metronome on the new clock.
3. **First band.** Drums, walking bass and piano comping for Medium swing, Bossa and Even 8ths, with the mixer and practice controls. First sounds from free sets; Will's libraries only once their makers give written permission.
4. **Library sync.** `songs` table and PHP endpoint, so imported songs follow the member.
5. **More grooves and instruments.** The rest of the style list, iReal style-name mapping, organ, vibes, Rhodes, guitar comping from our CAGED voicings, Web MIDI out.
6. **App.** Offline caching and the iOS audio settings in the Capacitor build.

## Decided (Dec 18)

- Import is for members only.
- Aim for as many iReal styles as possible.
- Drums: Superior Drummer 3; other instruments: Kontakt libraries. Licensing limits above apply.

## Open questions for Will

1. Which Kontakt libraries (product names)? We need each one's EULA, and who to ask for permission.
2. Should we write to Toontrack and the library makers for permission, and do you want to record any instruments yourself?
3. Send the `.md` notes from your DAW's audio engine when ready.
4. Which styles first? Default order: Medium swing, Bossa, Even 8ths, Ballad, Waltz, Funk.
5. A playlist of your own iReal songs to test the importer with.

## References

- [ireal-reader](https://github.com/pianosnake/ireal-reader) (MIT): JavaScript parser, unrolls repeats and endings.
- [pyRealParser](https://github.com/drs251/pyRealParser): Python parser.
- [Data::iRealPro](https://metacpan.org/pod/release/JV/Data-iRealPro-1.15/lib/Data/iRealPro.pm): Perl converter with format notes.
- [ireal-musicxml](https://awesome.ecosyste.ms/projects/github.com%2Finfojunkie%2Fireal-musicxml) and [musicxml-player](https://awesome.ecosyste.ms/projects/github.com%2Finfojunkie%2Fmusicxml-player) (GPL-3.0): reference only.
- [spessasynth_lib](https://github.com/spessasus/spessasynth_lib) (Apache-2.0): SoundFont synth for the browser.
