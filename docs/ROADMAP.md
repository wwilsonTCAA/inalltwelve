# Roadmap and status

The one list of what's built, what's next and what Will still has to do. Updated Dec 19, 2026. Keep it current: when a feature ships, a decision is made or a to-do is done, change its line here in the same PR.

Two numbered lists exist, and they never share numbers in writing:

- **Roadmap items 1 to 18** (this file). Write "roadmap item 7".
- **Competitor features 1 to 13** in [`FEATURE-ROADMAP.md`](FEATURE-ROADMAP.md), which is roadmap item 14 broken down, with the placement rules. Write "competitor feature 3" or "`docs/FEATURE-ROADMAP.md` item 3".

How the site runs (hosting, settings, site map) is in [`SETUP.md`](SETUP.md). Domains, services, app versions, analytics, money and legal are tracked in [`OPERATIONS.md`](OPERATIONS.md), the business register. Every doc is listed in [`README.md`](README.md).

## Will's to-do

- **Check the first 50 songbook tunes.** They're live in the Songs tab as drafts (Dec 18). Play each one through and tell Claude what to fix; checked tunes get `checked` set in `chord-map/songbook.js`.
- **Set the Mr. P.C. play-along timing.** In Chrome, logged in: open Play along on Mr. P.C., press **Bar 1 is now** at two chorus starts, then **Share this timing**. The listener couldn't find bar 1 on its own (`PLAY-ALONG-PLAN.md`).
- **Test the site's email.** Send yourself a contact-form message and approve a test sign-up, then check `/admin/mail.php` and your inbox. Contact form and approval emails haven't been confirmed arriving yet.
- **OK the 12 Tracks rename** when you're ready: the recorder still says Recorder on the site, and 12tracks.com isn't pointed anywhere yet (`RECORDER-PLAN.md`, "Direction: 12 Tracks").
- **Share your DAW code** with Claude for 12 Tracks: a GitHub repository added to this project, or a folder on your Mac. Its C mixer, disk streaming and effects may run the recorder's sound (`RECORDER-PLAN.md`, "Built to stay smooth with twelve tracks").
- **Fill in the business register's unknowns** (`OPERATIONS.md`): where 12tracks.com and 34tracks.com were registered and when they expire, and what Bluehost and GitHub cost and when they renew.
- **Set up Stripe** when you're ready to charge (roadmap item 1).
- **Answer the open questions** listed in the plans below (each plan ends with "Open questions for Will").

Done: Google Analytics setup (Dec 18: custom dimensions, 14-month retention, user-provided data off); support@inalltwelve.com forwarder (Dec 18); YouTube key for the play-along recording list (Dec 18: key "In All Twelve recording search" in Google Cloud project `in-all-twelve`, limited to the YouTube Data API v3 and to `inalltwelve.com/*` and `qyb.sib.mybluehost.me/*`, saved as `youtube_api_key`; 100 searches a day, each song cached a week); Claude API key for chart photos (Dec 18).

## Status at a glance

| # | Item | Status | Plan |
|---|---|---|---|
| 1 | Stripe payments | Not set up; site is free, Subscribe hidden | below |
| 2 | Student price | Decided Dec 18 (beta) | below, `pricing` report |
| 3 | Email | Built; delivery not yet confirmed | `SETUP.md` (`/admin/mail.php`) |
| 4 | Style guide and redesign | Live (Dec 17 to 19); a few items open | `STYLE-GUIDE.md` |
| 5 | Mobile app | Installable web app live; store apps planned | `FEATURE-ROADMAP.md` item 3 |
| 6 | Lessons and instructor tools | First version live; classes, ensembles and jam sessions planned | `INSTRUCTOR-PLAN.md` |
| 7 | iReal Pro import and band | Live; account sync next | `IREAL-PLAN.md` |
| 8 | Bass map | Live (Dec 18) | `BASS-PIANO-PLAN.md` |
| 9 | Piano map | Live (Dec 18) | `BASS-PIANO-PLAN.md` |
| 10 | Voice control | Phases 1 and 2 live | `VOICE-PLAN.md` |
| 11 | Song library and sharing | 50 draft tunes and library drawer live; sync and sharing planned | `SONG-LIBRARY-PLAN.md` |
| 12 | Chart from a photo | Live; community charts planned | `CHART-PHOTO-PLAN.md` |
| 13 | Play along with recordings | Phase 1 live | `PLAY-ALONG-PLAN.md` |
| 14 | Competitor features | 1 to 6 and 8 live; photo import live; the rest planned | `FEATURE-ROADMAP.md` |
| 15 | Record yourself over the band | Built Dec 19, admins only | `RECORDING-PLAN.md` |
| 16 | Four-track recorder ("12 Tracks") | Phase 1 built Dec 19, open to all; performance engine (lossless, streaming, built for twelve tracks) planned first, then voice control, tape sharing and band tracks | `RECORDER-PLAN.md` |
| 17 | Phrases (licks and arpeggios) | Phases 1 and 2 live Dec 19; Phrase groups layout Dec 19 | `LICKS-PLAN.md` |
| 18 | Learning suite (ear training by voice, theory guide, Ask, scores, timing grades) | Planned Dec 19 | `LEARNING-SUITE-PLAN.md` |

## The items

1. **Stripe.** Create the account, a Product "Student membership" with two Prices ($5 a month, $40 a year) and, for the founding offer, a third ($30 a year), a webhook to `https://inalltwelve.com/stripe-webhook.php` (events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`), and turn on the customer portal. Then put the secret key, webhook secret and price ids in `config.local.php` (`stripe_price_monthly`, `stripe_price_yearly`, and optionally `stripe_price_founding_yearly` with `founding_until`). Start in test mode. Students then pick Join yearly or Join monthly on their account page; students linked to a teacher get `trial_days_with_teacher` free days (30) on their first subscription. Teachers and admins never pay.
2. **Student price.** Will (Dec 18): $5 a month or $40 a year, a $30-a-year founding price, and a 30-day trial for students with a teacher. Teachers are free. It's a beta price and may change, so **no amounts appear anywhere on the site**: they live only in Stripe and show on Stripe's checkout page. The homepage plan card stays "Opening soon". Reasoning: Claude's competitor and pricing report (Dec 18).
3. **Email.** Site mail (password resets, contact form, sign-up alerts, approvals) goes out through PHP `mail()` with `-f` and `mail_from` (`no-reply@inalltwelve.com`). `/admin/mail.php` logs every send and has test buttons. Still to confirm that it arrives (Will's to-do).
4. **Style guide and redesign.** Agreed with Will Dec 17 to 19: light "Lead sheet" and dark midnight-blue "Night session" themes, Manrope, brand blue, the 12 tile. Rules and the open list: `STYLE-GUIDE.md`.
5. **Mobile app version.** An app alongside the website, sharing the same accounts and membership. Installable web app live (Dec 18, competitor feature 3); App Store and Google Play (Capacitor wrapper) next. The recorder may ship as its own store app (item 16).
6. **Lessons and instructor tools.** Teachers keep a list of students, open a student, and write pages into that student's Lessons (chords, voicings, changes, tunes, practice items, notes, phrases), which show up in the student's app as paper-style pages. Live: teacher and student logins with admin approval, practice history for teachers, the Lessons tab (renamed from Lesson book, for every student since Dec 19, including their own lessons). Next: invites, tune books, audio notes. Planned (Will, Dec 19): **classes and ensembles**, where a teacher starts a class, loads a piece on every student's device, pages turn for everyone as the group plays, and each student marks up their own copy, all by voice where possible; plus **jam sessions**, where anyone starts a session, others join by code and anyone calls tunes from their songbook. Small combos and chord charts first (Will). Plan: `INSTRUCTOR-PLAN.md`.
7. **iReal Pro import and playback.** Members load their own iReal Pro songs and play them with a drums, bass and piano band, with the neck and charts following bar by bar. Live (Dec 18): import, My songs on the device, eight grooves, and the same band on the Progression chart. Next: account sync, more grooves and sounds. Plan: `IREAL-PLAN.md`.
8. **Bass map.** `/chord-map/?i=bass`, boxes named by root string and finger ("E2"). Live Dec 18. Plan and open questions: `BASS-PIANO-PLAN.md`.
9. **Piano map.** `/chord-map/?i=piano`, the same key-by-key harmony on a keyboard with hand zones. Live Dec 18. Plan: `BASS-PIANO-PLAN.md`.
10. **Voice control.** Users talk to the app instead of tapping: "show me a B flat nine chord", "load up Autumn Leaves", "slower". Phases 1 and 2 live (Dec 18): the Ask box for typed commands, the Voice button and "Hey 12" for spoken ones, captions and Undo. No AI step. Missed commands: `/admin/voice.php`. Plan: `VOICE-PLAN.md`.
11. **Song library and sharing.** One search over My songs, a teacher's tunes and our own changes-only songbook; share a tune in two taps; a preview page for visitors. We don't copy the iReal Pro forum's charts. Live (Dec 18): 50 draft tunes in `chord-map/songbook.js`, the Song library drawer with filters and sorting, per-tune key and tempo. Next: Keep, account sync, sharing. Plan: `SONG-LIBRARY-PLAN.md`.
12. **Import a chart from a photo.** A photo of a chord chart becomes a playable chart after a review screen, read by Claude Haiku (about $0.001 a photo). Live and working (Dec 18); charts are private and device-only until account sync. Next: Shared and Community charts with admin approval. Plan: `CHART-PHOTO-PLAN.md`.
13. **Play along with real recordings.** Pick a YouTube recording from a list (or paste a link); the app listens through the mic to find the beat, and the chords and neck follow. A teacher sets bar 1 once per recording and shares it. Spotify and Apple Music are ruled out by their terms. Phase 1 live Dec 18. Plan: `PLAY-ALONG-PLAN.md`.
14. **Features to match competitors.** Will approved them all (Dec 18). Each has a set place in the app and a voice command. Live: Lessons, practice reports, installable app, tuner and metronome, Hear me play, drills, YouTube play-along (item 13 here), photo import. Planned: concept clips, more grooves, community charts, progress map, PDF and MIDI export, offline use. Placement rules and build order: `FEATURE-ROADMAP.md`.
15. **Record yourself over the band.** Press Record on a song: the take keeps the mic and the band side by side, lined up and mixed on playback, saved privately to the account and shareable with a linked teacher; admins can't play anyone's takes. Built Dec 19 for admins only (`record_for`). Plan, legal notes: `RECORDING-PLAN.md`.
16. **Four-track recorder, to become "12 Tracks".** Record an idea, overdub more tracks, bring in voice memos, add simple effects, mix and download, at `/recorder/`. Free, no account, everything stays on the device. Phase 1 built Dec 19. Will's direction (Dec 19): rename to 12 Tracks (he owns 12tracks.com), market it as its own free app leading into In All Twelve, keep local storage in the store app; later, teachers promoted in it. Also Will (Dec 19): **100% voice control** ("record four bars at 100 BPM, go", "add a track", "delete track two"), with a click the player hears that stays out of the recording; and **passing tapes between people**: a whole session as one `.12tracks` file kept on the device, sent to a friend who records a track on top and sends it back; and **the band in 12 Tracks**: start a tape from a drum beat or a chart ("twelve-bar blues in A at 100"), with drums, bass and keys as tracks. Will (Dec 19): built for many tracks without bogging down the device, with recording quality first: lossless takes written straight to the device, one audio-thread engine that streams tracks from storage, and possibly Will's own C DAW engine through WebAssembly; this comes before going to twelve tracks. Nothing renamed on the site yet; that waits for Will's OK. Plan: `RECORDER-PLAN.md`.
17. **Phrases (licks and arpeggios).** Popular jazz phrases written once, key-free, so each plays in all twelve keys: dots on the neck that light in time, tab with rhythm and scale degrees, over the band. Called Phrases in the app since Dec 19 (the code and plan file still say licks). Live Dec 19: 20 starter phrases in Songs, the Lick module in Lessons, and (round 2) count-in, swing, sound and mix, sets, notation view, Write a phrase and Play or sing it in; (round 3) Phrase groups: list on the left, drag or tap into a group on the right, Next to play it with Tab/Notation/Both and Degrees/Notes/Order. Next: better lead sounds, account sync, community phrases, teacher audio clips. Plan: `LICKS-PLAN.md`.
18. **Learning suite.** Will's ideas (Dec 19) for a learning side that holds up at college level: a spoken ear training walk-through (the app plays a chord, the student says "dominant", the app answers and moves on, never called a quiz); Ask a music theory question; a theory guide written like a digital textbook; writing and keeping notation and scores; timing grades for anything recorded against a click, with challenges later; and 12 Tracks feeding into all of it. Planned Dec 19, nothing built. Suggested order: ear training, timing grades, guide, Ask, scores. Plan and open questions: `LEARNING-SUITE-PLAN.md`.

## Business and operations

Work that keeps the business running rather than adding features. Details and current state: [`OPERATIONS.md`](OPERATIONS.md).

| Area | Next step | Status |
|---|---|---|
| Domains | Point 12tracks.com at the recorder; decide what 34tracks.com does (likely redirect) | Bought Dec 19, not set up |
| Brand | Trademark search for "12 Tracks" before launch under the name | To do |
| App stores | Create Apple Developer and Google Play accounts when the store apps are near | Not started |
| Billing | Stripe (roadmap item 1), then a monthly money check; split billing into its own department doc then | Not started |
| Legal | Terms of service before payments; DMCA agent before community charts; lawyer review before recording opens to paying students; age 13+ at sign-up | To do |
| Analytics | Pick the few numbers we watch each month | Not decided |
| Running costs | Record what each service costs and when it renews | Partly known |
