# Record yourself over the band

Written Dec 19, 2026, from Will's ask: record yourself jamming with a song, keep the recording in your account, and share it with your teacher. Record the microphone and put it over the backing track rather than recording the speakers. Ideally, use an iPhone as the microphone for a Mac. Will wants it for the admin account first, and asked whether recording on a website raises legal or liability issues. He never wants to listen to anyone's recordings.

Roadmap item 15 in `docs/ROADMAP.md`. **Status: phase 1 built (Dec 19), admins only.**

## How it works

```
 band.js ── bus ── limiter ──┬── speakers / headphones  (what you hear)
                             └── right channel ─┐
 microphone ─────────────────── left channel ───┴── one recorder (MediaRecorder) ── take file ── api/takes.php ── app/takes/
```

- **Where:** a **Record yourself** row at the bottom of a song's controls in Songs. It shows a **Record** button, a microphone picker and **Hear myself**, plus the list of takes for that song. Folding the song panel hides it, except while recording.
- **Record:** the band starts from the top (with the count-in) and the take records two channels that are never mixed: the **microphone on the left** and the **band on the right**. The band is taken straight from the app's own sound, not through the microphone, so it's clean. Both channels come from the same recorder, so they stay locked together sample for sample.
- **Stop and keep** (or stopping the band, opening another song, or saying "stop recording") ends the take. It's saved to the account right away in pieces of about 1.5 MB, so a long take never hits the server's upload limit. If saving fails there's **Try again**, **Download it** and **Throw it away**. Takes stop at 20 minutes.
- **Lining up:** the microphone hears you a little after the band left the app (the trip out to your ears plus the trip back in through the mic). The take stores the browser's own estimate of that delay (`lag_ms`), and the player moves your part earlier by that much. **Line up** (−300 to +300 ms) fine-tunes it; **Line up for me** compares where notes start in the two channels and finds the best fit. That works when the mic also heard a little of the band (no headphones); with headphones it says to use the slider.
- **Playing a take:** ▶ plays your part over the band. **Mix and share** opens the take's sliders (You, Band, Line up), **Share with (teacher)**, **Download the mix** (a stereo WAV of exactly what you hear) and **Delete** (press twice). Slider changes are saved to the take, so the mix you set is the one your teacher hears.
- **Teachers:** a student's shared takes are listed under **Takes shared with you** on that student's page (`/students.php?id=…`), with Play and Download.
- **Voice:** "record me", "start recording", "stop recording".
- **Kept on the device** (`iat-rec-v1`, cleared by Reset settings): the chosen microphone, Hear myself, whether the takes list is open, and "Takes from every song". The mix of each take is kept on the server with the take.

### Microphones, including an iPhone

The picker lists every microphone the browser sees, and the choice is remembered. On a Mac with an iPhone nearby (Continuity, macOS Ventura or later), the iPhone shows up as **iPhone Microphone**, so it can be picked like any other mic. An audio interface (guitar straight in) shows up the same way. If the chosen mic is unplugged, the take uses the default mic and says so. Recording turns off the other mic users (voice commands, the tuner, Hear me play, Sing it), through the same one-mic helper.

Echo cancelling, noise suppression and automatic gain are turned off for the take, so the guitar sounds like a guitar.

**Not tried yet:** a real iPhone mic and a real audio interface. Bluetooth headphones add a lot of delay; the browser usually reports it, and Line up covers the rest.

## Who can record

`record_for` in `app/config.local.php` (default `admins`): `admins`, `everyone` (every approved login) or `off`. An admin working as the test teacher or test student records as that account, so sharing can be tried end to end. Visitors who aren't logged in never see the row. `takes_mb_per_user` (default 300) caps each person's space; the row shows how much is used.

## Who can hear a take

- The person who recorded it.
- A teacher the person is linked to (`teacher_students`), only after the person ticks **Share with (teacher)**, and only until they untick it.
- **Not site admins.** Will asked for this: there is no admin page for takes, `is_my_student()`'s admin shortcut isn't used, and **View as** on a real person shows no takes and plays none (Work as the test accounts still does).

The files live in `app/takes/` (blocked from the web like the rest of `app/`, and excluded from deploys) with random names. `api/takes.php` serves a file only after `take_can_hear()` says yes.

## Legal and liability

Not legal advice; this is what the build does about each risk. Worth a look from a lawyer before recording opens to paying students.

1. **Recording people.** Laws on recording others (such as two-party consent in some US states) are about recording conversations without consent. A take records the person who pressed Record, who can see the browser's mic light. It only records after a press, and it stops when the band stops. The privacy page asks people to record only themselves, or people who agreed.
2. **Children.** The US children's privacy law (COPPA) counts a voice recording of a child under 13 as personal information that needs a parent's consent. The site already says it isn't meant for under-13s; the privacy page now says takes are for 13 and older. If students under 13 are ever allowed (an open question in `docs/INSTRUCTOR-PLAN.md`), recording needs parent consent or stays off for them.
3. **Privacy.** Voice recordings are personal data under GDPR and US state privacy laws. Takes are private by default, deletable at once, never sent to analytics or anyone else, never used for training, and listed on the privacy page. Admins can't listen. We don't analyse voices, so voiceprint laws (such as Illinois's) don't apply.
4. **Copyright.** The band plays our own changes-only charts (chord progressions aren't protected). A player's take of a melody they play is a private practice copy kept for them and their teacher, not published. Takes are never public, which keeps us out of hosting other people's music for the world. Recording a YouTube play-along is blocked (YouTube's terms forbid separating its audio), so the Record button says to close play-along first.
5. **Storage and loss.** A per-person space limit keeps the shared hosting from filling. Takes are deleted with the account when someone asks us to delete it. Bluehost backups apply; we don't promise to keep takes forever.

## Later

- Open to students (set `record_for` to `everyone`), once Will has tried it, and with the Stripe split (members only, or a few free takes).
- Notify the teacher when a take is shared (a dot on the student in `/students.php`, or an email).
- Teacher comments on a take, at a time in the take.
- Record over a Custom chart, not only Songs.
- Loop a section and record several passes; keep the best one.
- Use the iPhone app (store app, `docs/FEATURE-ROADMAP.md` item 3) as a wireless mic for the computer app without Continuity: needs a live link between the two devices.
