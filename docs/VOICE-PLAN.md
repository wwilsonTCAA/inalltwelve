# Voice control: plan

Status: phase 1 (typed command box) and phase 2 (mic and "Hey 12") built Dec 18, 2026. Written Dec 18, 2026. Roadmap item 10 in `docs/ROADMAP.md`.

## Goal

Voice becomes a main way to drive the app. A player with a guitar in their hands says what they want ("show me a B flat nine chord", "load up Autumn Leaves with the chart", "slower", "next voicing") and the app does it, without scrolling, tapping or clicking. Touch stays for anyone who prefers it, but every screen is designed so that the common actions can be spoken.

## Principles

1. **One command list for taps and voice.** Every action in the app (pick a chord, change key, switch neck view, start the band) becomes a named command with typed arguments, run through one dispatcher. Buttons call it, the voice layer calls it, and later lessons and an instructor's "open this for the student" links call it. Voice never reaches into the page by itself, so anything voice can do, a tap can do, and new features get voice for free once they are commands.
2. **Fast path first, smart path second.** Most commands are short and predictable ("B flat nine", "key of G", "targets view"). A small grammar on the device handles those instantly, for free, offline. Only what the grammar can't read goes to Claude on our server.
3. **Always show what was heard and what happened.** A short caption ("Heard: B flat nine. Showing B♭9") appears on every command, with an Undo. A wrong guess costs one word ("undo", "no, B flat minor nine").
4. **Hands stay on the guitar.** Listening must start without touching the screen: a Bluetooth foot pedal, a wake phrase, or a keyboard key, not only a mic button.
5. **Text, not audio, leaves the device** wherever we can manage it (see Privacy).

## Starter command list

Mapped to what the fretboard map (`chord-map/app.html`) does today. Examples are what a user might say; the grammar accepts the usual variations ("B flat", "B♭", "bee flat"; "nine", "9", "dominant nine").

### Chords

| Say | Does | Today's feature |
| --- | --- | --- |
| "Show me a B flat nine" / "B flat nine" | Shows B♭9 on the neck and in the chord card | Any chord picker (root, quality, color) |
| "B flat minor seven flat five" / "half diminished on B" | Picks the chord, including every quality in `COLORS` | Same |
| "Make it a thirteen" / "add the nine" | Changes the color of the current chord | Color select |
| "Next voicing" / "previous voicing" / "voicing three" | Steps through the chord's grips | Voicing arrows |
| "Show the A shape" / "E shape" | Focuses one of the five chord shapes | Chord shape picker |
| "Play it" / "strum it" | Plays the chord | Play button and strum sound |
| "What's in that chord?" / "spell it" | Reads out and highlights the tones (R, 3, ♭7, 9) | Tone labels |

### Keys and scales

| Say | Does | Today's feature |
| --- | --- | --- |
| "Key of E flat" / "E flat major" / "C minor" / "A blues" | Sets key and scale | Key and Scale selects |
| "Up a half step" / "down a whole step" / "transpose to G" | Moves the key | Key select |
| "Triads" / "sevenths" / "jazz color" | Sets the chord tier | Tier buttons |
| "Open my lessons" / "lessons" / "my lesson book" | Opens the Lessons tab (students) | Lessons (`chord-map/book.js`) |
| "Show the two chord" / "the five" / "flat seven" | Picks a chord by numeral in the current key | Key chords and borrowed chords tabs |

### Neck and view

| Say | Does | Today's feature |
| --- | --- | --- |
| "Whole neck" / "box view" / "targets" / "side by side" | Switches the neck view | Neck view (whole, box, targets, multi) |
| "Show target notes" / "show color notes" | Targets view with the current chord | Targets view |
| "Bigger" / "smaller" / "fit the screen" | Resizes the fretboard | Fretboard size and Fit |
| "Settings" / "help" / "close" | Opens and closes panels | Settings, Help |
| "Dark mode" / "light mode" / "nylon guitar" / "jazz guitar" | Display and sound settings | Settings panel |

### Progressions

| Say | Does | Today's feature |
| --- | --- | --- |
| "Two five one in B flat" / "load a jazz blues" / "twelve bar blues in A" | Loads a preset progression in a key | Progression presets |
| "Add a D minor seven" / "add the four chord" | Appends a chord to the progression | Next-chord slot |
| "Remove that" / "move it earlier" / "make it two beats" | Edits the selected chord | Edit selected chord |
| "Save it as Tuesday practice" | Saves the progression | Save, Save as new |

### Songs and playback

| Say | Does | Today's feature |
| --- | --- | --- |
| "Load up Reunion Blues with the chart" | Opens the song in the Songs view with the bar chart | Songs view, Search songs |
| "Play" / "start" / "stop" / "pause" | Starts and stops follow-along | Follow along Start/Stop |
| "Slower" / "faster" / "tempo one twenty" | Changes the tempo | Tempo, Slower, Faster |
| "Loop the blues" / "full chart" | Chooses the song's form | Song forms |
| "Go to bar seventeen" / "back to the top" / "take it from the bridge" | Jumps in the chart | Bar chart (new: needs a "go to bar" command) |
| "Back to B flat blues" | Returns to the song's own key | "Back to key" button |

### Tuner and metronome (built Dec 18)

| Say | Does |
| --- | --- |
| "Tune up" / "tuner" | Opens Tools > Tuner and starts listening |
| "Drop D tuning" / "DADGAD" / "open G" / "bass tuning" / "standard tuning" | Picks the tuning and starts the tuner |
| "Stop the tuner" | Turns the tuner off and closes the sheet |
| "Click at ninety" / "metronome" | Sets the tempo (shared with the band) and starts the metronome |
| "Three beats" / "six beats per bar" | Beats per bar (2 to 7) |
| "Stop the click" / "stop" | Stops the metronome |

### Hear me play and drills (built Dec 18)

| Say | Does |
| --- | --- |
| "Listen to me" / "hear me play" | Turns on Hear me play (the mic hears your notes and lights them on the neck) |
| "Stop listening" | Turns Hear me play off when it's on; otherwise turns off the "Hey 12" wake phrase, as before |
| "Start a note drill" / "quiz me on intervals" / "chord drill" / "major or minor drill" / "target notes drill" / "shapes drill" | Opens Practice and starts that drill |
| "Practice" / "drills" | Opens the Practice tab |
| "Stop the drill" | Ends the drill |
| "Show me a phrase" / "phrases" / "licks" / "open the bebop scale lick" | Opens Phrases in Songs, or the phrase whose title matches |
| "Play the set" | Plays your set of phrases in a row |
| "Play the lick" / "stop the lick" / "next key" / "close licks" | Plays or stops the open lick, moves it up a 4th, or goes back to the song |

### App

| Say | Does | Today's feature |
| --- | --- | --- |
| "Install the app" / "add to home screen" | Opens Settings at Install the app, or shows the steps for this browser | Settings > App |

### Coming with the other plans

- **iReal band** (`docs/IREAL-PLAN.md`): "play it as a bossa", "drums only", "mute the piano", "count me in", "four times through", "import my iReal playlist" (import still needs a tap, since it opens a file or link).
- **Lesson book** (`docs/INSTRUCTOR-PLAN.md`): "open my lesson book", "open this week's lesson", "next page", "play the tune my teacher assigned". For instructors: "open Sam's book", "add a note: work on the A shape in G", "assign Blue Bossa in C at ninety", with the lesson editor still showing the result before Save.
- **Questions** (Claude path only): "what scale goes over a B flat nine?", "why does the four chord sound bluesy here?". Answers are short, shown on screen, and can light up the neck.

## How it works

```
 mic ─► speech to text ─► text ─► 1. local grammar ── match ──► command ─► dispatcher ─► screen + caption
                                      │ no match                     ▲
                                      ▼                              │
                               2. /api/voice.php ─► Claude ─► command JSON (validated)
```

1. **Listening.** A mic button, and a wake phrase (see Decided). A keyboard key works too on a computer.
2. **Speech to text.** See the options below. The result is plain text plus a few alternatives.
3. **Local grammar.** A small parser in JavaScript that knows note names (including how speech engines spell them: "be flat", "B-flat", "b♭"), chord qualities, numbers, key and view words and the command verbs. It returns a command such as `{cmd:"showChord", root:"Bb", quality:"dom", color:"9"}`. It also matches song titles against the library with fuzzy search. This handles most commands in well under 50 ms.
4. **Claude fallback (on hold, see Decided).** If the grammar finds nothing, or the user asks a question, the text (never audio) goes to a new PHP endpoint, `api/voice.php`, which calls the Claude API with curl, the same way `app/bootstrap.php` calls Stripe. The request holds the command list as tools with strict schemas, the current state (key, chord, view, song) and the candidate song titles. Claude returns one or more commands, or a short answer. The server checks the result against the schema before the app runs it. The API key lives only in `app/config.local.php`.
5. **Dispatcher.** Runs the command, updates the screen, shows the caption, and keeps an undo stack.
6. **Talking back (optional).** The browser's built-in speech output (`speechSynthesis`) can read short answers, off by default and never over the band.

## Speech to text options

| Option | Where it runs | Cost | Privacy | Speed | Notes |
| --- | --- | --- | --- | --- | --- |
| **Browser Web Speech API** (`SpeechRecognition`) | Chrome sends audio to Google; Safari (Mac, iPhone, iPad) uses Apple's recognizer, on the device where it can; newer desktop Chrome can run it on the device (on-device mode, a one-time language download) | Free | Audio goes to Google or Apple unless on-device | Live partial results, about 0.3 to 1 s | Not in Firefox, and not dependable in Edge or some Android browsers ([support table](https://caniuse.com/web-speech)). We can't reliably teach it our vocabulary, so the grammar must cope with its spellings. Fine for a first version. |
| **Native speech in the app** (iOS `SpeechAnalyzer` / `SFSpeechRecognizer`, Android `SpeechRecognizer`) through a Capacitor plugin | On the phone, on-device on recent phones | Free | Stays on the device | Fast | The best path once the app is wrapped. Same grammar and Claude fallback behind it. |
| **Cloud speech service** (Deepgram, OpenAI transcribe, AssemblyAI, Google) | Their servers, through our PHP endpoint or a short-lived token | About $0.003 to $0.007 per minute of listening ([2026 price survey](https://awesomeagents.ai/pricing/transcription-api-pricing/)); push to talk keeps it to seconds per command | Audio leaves the device to a third party | Streaming, about 0.3 to 0.5 s | Works in every browser, and these services take custom vocabulary ("B flat nine", "Mixolydian", song titles). A fallback for Firefox or if browser accuracy disappoints. |
| **Whisper in the browser** (WebGPU) | On the device | Free | Stays on the device | 1 to 3 s per phrase on good hardware, slow on older phones | A large download (tens to hundreds of MB). Worth testing later for a private, offline mode. |

**Recommendation:** start with the browser's Web Speech API plus our grammar, move to native on-device speech when the app is wrapped, and keep a cloud service in reserve for browsers without speech or if music words come out badly.

### The Claude part

- **Model:** Claude Haiku 5.5 for turning a sentence into commands (fast and cheap: $0.10 per million input tokens and $0.50 per million output). A command request is about 2,000 input tokens (command list, mostly cached) and 50 output tokens, so roughly **$0.0002 per command**, about 20 cents per thousand. Questions about theory could go to a larger model if Haiku's answers fall short; even Claude Opus 5.5 is about a cent per answer.
- **Latency:** about half a second to a second on top of speech, which is why the local grammar handles the everyday commands.
- **Limits:** members only, with a per-member daily cap and logging of the text and chosen command (no audio) so we can grow the grammar from real phrases.
- **Privacy:** only the transcribed sentence and the app state go to Anthropic. The privacy page says so.

## Hard parts

- **The guitar and the band are loud.** The mic hears the strings and, once the band exists, the backing track. Push to talk avoids most of it. With the band playing, we turn on the browser's echo cancellation, dip the band while listening, and prefer headphones.
- **Music words.** Speech engines write "B flat nine" as "B flat 9", "be flat nine", "B9 flat" or "Bb9", and "A minor" as "a minor". The grammar normalizes all of these, and the caption shows what was understood so mistakes are obvious. Words like "sharp", "flat", "nine", "dim", "half diminished", "sus", "add" and roman numerals get test cases.
- **Song titles.** "Load up X" only works if X is in the library: built-in songs today, imported iReal songs and the `songs` table later (iReal plan phase 4). Fuzzy matching handles near misses, and the app asks "Did you mean Blue Bossa or Blue Monk?" when two fit.
- **Hands-free listening.** Always-on listening drains battery and raises privacy questions. A wake phrase needs a wake-word engine (open-source ones such as openWakeWord, or a paid one such as Picovoice). That waits until push to talk is proven.
- **Discoverability.** A "What can I say?" sheet, listing commands for the current screen, opens from the mic button and by saying "what can I say".

## Fit with the app and other plans

- **App:** the same web code runs in the Capacitor wrap; only the speech to text step changes to native. The mic button sits in the app bar per `docs/STYLE-GUIDE.md` (app-first screens), and the caption appears as a short toast at the bottom of the stage, not a floating window.
- **iReal band:** voice controls transport and band ("play", "slower", "drums only"). The band engine's audio clock means a spoken "stop" lands on the beat.
- **Instructor module:** students open lessons by voice; teachers can dictate notes into a lesson. Assignments still need Save so a misheard word is never published.
- **Piano and bass:** the commands name chords and keys, not strings, so the same commands work for the piano and bass modules with their own view words.

## Build phases

1. **Command dispatcher and a typed command box. Built Dec 18.** See "Phase 1 as built" below.
2. **Push to talk in the browser.** Mic button, space bar and foot pedal; Web Speech API; captions and undo; "What can I say?" sheet. Chords, keys, views, progressions and playback from the starter list.
3. **Claude fallback.** `api/voice.php`, the command tools, caps and logging. Free phrasing, song search by voice, and short theory answers.
4. **Hands-free while playing.** Echo cancellation and band dip, wake phrase trial, talking back.
5. **App.** Native on-device speech in the Capacitor wrap; voice in the lesson book and band.

## Phase 1 as built

In `chord-map/app.html`:

- **One action path.** The page's tap handler became `act(data, button)`: taps, typed commands and later spoken ones all call it with the same `data-*` names the buttons carry. Commands that mirror keyboard shortcuts (next chord, voicing, shapes) send the same key presses.
- **Ask button** in the app bar (and the <kbd>/</kbd> or Cmd/Ctrl+K keys) opens the "Tell the app" sheet: a text box, plus a "What can I say?" list of tappable examples.
- **Rules, no AI.** `cmdTokens` cleans the text (punctuation stripped, number words and ordinals to digits, "minor"/"m"/"min" and similar folded together, ♭ and ♯ read). `cmdClauses` splits on "and"/"then", pulls out "in the A shape", and runs "in B flat" first as a key change. `CMD_RULES` is checked in order, most specific first; the last rule reads any chord name.
- **Chords outside the key.** "Show me a B flat nine" focuses B♭9 where it sits in the current key's chord row. If it isn't there, the key changes to one where it is: a dominant chord becomes I in its blues key, a major chord I in its major key, a minor chord i in its minor key, a half-diminished or diminished chord vii in the harmonic minor a half step up. Augmented chords go into the progression.
- **Feedback.** Each command shows a caption at the bottom ("“B flat nine” Showing B♭9, the I9 chord in B♭ blues (key changed)") with Undo, which restores the whole state from before the command. A command that is understood but can't act says why ("A blues has no II in its chord row"). Anything unrecognized says so and the box stays open.
- **Log.** The last 300 commands (text, rules used, success) are kept on the device in `localStorage` under `iat-cmd-log-v1`, to grow the rules from real phrasing. Nothing leaves the device.
- **Testing.** `window.__caged.cmdRun(text)` runs a command from the console and returns `{ok, msg}`.

## Phase 2 as built

- **Voice button** in the app bar (or the <kbd>M</kbd> key, or the mic beside the Ask box): listens for one command with the browser's speech recognition (`SpeechRecognition`), shows the words as they come in, runs them through `cmdRun`, then stops. The speech engine's alternatives are tried in order and the first one the rules can read is used.
- **Voice hot key (Settings, Dec 18):** members pick the key that starts listening (default <kbd>M</kbd>). Any key or combo works except ones the map already uses (arrows, 1-7, C A G E D, T, [ ], Space, /) and common browser shortcuts (Ctrl/Cmd + C, V, X, Z, K and so on). A combo with Ctrl, Alt or Cmd, or an F key, also works while typing. Stored on the device as `iat-voice-key`.
- **"Hey 12" (hands-free):** a checkbox in the Ask sheet, or say "hands free" / "listen for Hey 12"; "stop listening" turns it off. The mic stays on but acts only on speech containing "Hey 12" ("hey twelve", "hi 12" and "okay 12" count too). "Hey 12, B flat nine" runs at once; a bare "Hey 12" opens a 6-second window for the next sentence (the mic button does the same while hands-free is on). Everything else is ignored, with a 1-second cooldown after each command. The browser ends sessions after a pause, so the app restarts listening while hands-free is on. The setting is kept, but on the next visit the mic restarts by itself only if the browser already allows it, so there is never a surprise permission prompt.
- **Where speech goes:** Chrome sends the audio to Google and Safari to Apple to turn it into text; In All Twelve receives nothing. Firefox has no speech recognition, so the app says so and the typed box still works.
- **Testing:** a fake `SpeechRecognition` (injected before the page loads) feeds transcripts; covered listen-once, interim captions, alternatives, the M key, ignored chatter, "Hey 12" with and without a command, restart after the browser ends a session, "stop listening", and a browser without speech.

## Missed commands (built Dec 18)

So we can see what people try to say and teach the rules new phrases:

- **What's sent:** after a typed or spoken command, the fretboard map posts to `api/voice-miss.php` when the command wasn't understood (`missed`), was understood only in part (`partial`), or was undone within 20 seconds (`undone`). It sends the words, the speech engine's other hearings, which rules matched, and where the player was (view and key). Never audio, never an IP address. Logged-in members are linked by user id.
- **Opt-out:** "Help teach it: send commands it misses (words only)" in the Ask sheet, on by default, kept on the device. The Ask sheet's note says what is sent.
- **Storage:** the `voice_misses` table (in `app/schema.sql`), created on first use. At most 60 reports per session per hour.
- **Admin page:** `/admin/voice.php` groups misses by phrase, most common first, with the latest wording, other hearings, spoken or typed, and context; a list of the latest 100; 7 days / 30 days / all time; a Handled button per phrase; and a CSV download to hand to Claude. Only accounts listed under `admin_emails` in `app/config.local.php` can open it (linked from the account page).
- **Teaching a phrase:** add a word to `CMD_WORD` (for example `cord` → `chord`), a pattern to a rule's `test` in `CMD_RULES`, or a new rule; check it with `__caged.cmdRun('...')`; then mark the phrase Handled.

## What MPA+ (Will's DAW) teaches

Will's notes on the voice commands in his own DAW, MPA+ (Dec 18): everything runs on the Mac (Silero VAD, Whisper large-v3-turbo on MLX, MiniLM sentence embeddings, and a local Qwen3-30B with a LoRA adapter for hard phrases), with push to talk on a held key and an always-listening toggle. What carries over:

- **A ladder, cheapest step first:** rules for numbers and names, then embedding match against example phrasings, then an LLM only for what the logs show the first two miss. Sending every command to an LLM took 1.4 to 3.3 s per command there. Phase 1 is the rules step; an embedding step (MiniLM runs in the browser) is the next rung before any LLM.
- **Always listening needs guards.** 84.5% of what MPA+ heard while always listening wasn't a command, and it acted on Will talking to other programs. So: act only on a high match score, a 1 s cooldown after each action, mute the mic while the app makes sound, and treat only deliberately started speech (button or key) as able to change saved things.
- **Strip punctuation** before matching ("stop." vs "stop"). Done in `cmdTokens`.
- **Load speech models in the background**, never at startup, and only after the user agrees to the download.
- **A recognized command that does nothing must say so.** Done.
- **Log every transcript from day one.** Done, on the device.

## Decided (Dec 18)

- **Listening:** a mic button and/or a wake phrase. No foot pedal (Will has none). Per the MPA+ lessons, the wake phrase listens only for itself and opens a short command window, with the guards above.
- **Claude:** sending the transcribed sentence (no audio) is fine, but Will would rather not set up Claude API calls for now. Phases 1 and 2 need no AI at all; the next step up is on-device embedding match. Whether an AI step is needed later is decided from the command log.
- **Talking back:** captions only for now; spoken replies later.
- **Language:** English only.
- **Phase 1:** built now (above).

## Why not "claude -p"

Will uses `claude -p` (Claude Code's non-interactive mode, signed in with his Claude subscription) on other projects and asked whether members' commands could go through it instead of the API. It can't, for two reasons:

- **Terms.** Claude Code's [legal and compliance page](https://code.claude.com/docs/en/legal-and-compliance) says subscription (OAuth) sign-in is for the subscriber's own ordinary use, and that developers building products must use API keys; Anthropic does not permit routing requests through Free, Pro, Max or Ultra plan credentials on behalf of their users. Running `claude -p` on our server, under Will's plan, to answer members would be exactly that.
- **Hosting.** Bluehost shared hosting can't keep a Node-based CLI and its sign-in running for web requests, and each call would take seconds.

So any AI step for members would use the Claude API with our own key, billed to us, members only. For now there is none: phases 1 and 2 run on rules, and the command log decides whether a later step is needed (an on-device embedding match comes before any AI, per the MPA+ ladder).

## Open questions for Will

1. None right now. Next: try it on a phone and in Chrome and Safari, and send phrases that didn't work.
