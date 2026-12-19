# Instructor module and lesson book: plan

Status: phase 1 (teacher and student logins with approval) built Dec 18, 2026, plus practice history for teachers and the first lesson book (below); the rest is plan only. Written Dec 18, 2026. This is roadmap item 6 in `docs/ROADMAP.md` (it replaced "Lesson plans") and leans on the iReal plan in `docs/IREAL-PLAN.md`.

## Goal

A teacher uses their version of the app the way they use paper today. They open their student list, pick a student, and write into that student's lesson book: chords to learn, exact voicings, tunes and changes to work on, notes. When they press Save, the new page shows up in the student's lesson book within seconds, as a tab that looks like a sheet of paper. Everything on the page is live: tap a chord and it shows on the neck, tap a tune and it plays with the band.

Later the teacher also hands out whole books of tunes (a Real Book or iReal Pro style library) for the student to work through.

## Words used here

- **Teacher** (or instructor): a teacher login. Has a student list and writes lessons.
- **Student**: a student login, linked to one or more teachers. A student can have more than one instructor.
- **Lesson book**: everything one instructor has given one student. Each instructor gets their own book in the student's app.
- **Lesson**: one page in the book, shown as a tab ("Lesson 1", "Lesson 2", or any title the teacher gives it).
- **Module**: one section on a lesson page that the teacher fills in: chords, voicings, a tune, notes and so on.
- **Tune library**: the charts a student can open and play: built-in songs, their own iReal imports, and books their instructor shares.

## What exists today

- Accounts: our own PHP login with a `users` table. There are no roles yet; anyone logged in is a member (or will be once Stripe is on).
- The chord map already has a hard-coded lesson: `LESSON` in `chord-map/app.html` holds the I, IV and V grips (7th shells, 9ths, 13ths) from a lesson on Dec 16, stored in B♭ and moved to any key. Picking **Lesson** in the Chords row swaps the chord row for those grips. This is the first lesson book page in all but name, and its format (`deg` plus a fret array `fr`, with optional `ghost` root) becomes the voicing block below.
- The Songs view has changes-only charts with a beat clock, and the iReal plan adds imported songs and a backing band.
- Everything the chord map remembers lives in `localStorage` on the device. Nothing syncs to the server yet.

## Logins and approval

Decided by Will (Dec 18):

- **Everyone who uses the app needs a login**, and every login is either a **teacher** login or a **student** login. Sign-up asks which one ("I'm a teacher" / "I'm a student"). Will's own account is **admin**.
- **The administrator approves every new login** until the payment system is on. A new account starts as *pending*: it can sign in, but sees only a "Your account is waiting for approval" page. Will gets an email for each sign-up and approves or declines it on an admin page (`/admin/accounts.php`), where he can also change a login between teacher and student.
- This covers the chord map too: once accounts are built, the chord map and every other tool need an approved login. (Today, with Stripe off, the chord map is open to everyone; that ends when approval goes live.)
- **After payments are on**, a student's access comes from their membership instead of approval. Teacher logins stay approved by hand, since they are free.

Other account rules:

- **Linking a student.** A teacher adds a student by email. If the email has an account, the student gets an invitation to accept in the app. If not, they get an email with a sign-up link that links them on sign-up (and still goes through approval). A teacher can also share a short invite code or link ("Join Will's studio").
- Either side can end the link. When it ends, the student keeps a read-only copy of their book (it's their paper), and the teacher keeps their own copies of what they wrote.
- **Young students.** If any students may be under 13, US law (COPPA) needs a parent's consent before we collect their data. The simplest safe path is that a parent creates and owns the account, and the student uses it. Until that is built, accounts stay 13+, as the sign-up page should say.

## The instructor's side

### Student list

The instructor's home screen in the app: a list of their students with name, photo or initials, last lesson date, last time the student opened the book, and a small "new" mark on anything the student has finished or asked. Search, sort by name or by next lesson, and groups (for a class or a band, so one lesson can go to everyone in it).

### Student profile

Tapping a student opens their profile:

- **About**: name, instrument (guitar now, bass later), level, goals, regular lesson day and time, and contact details the student chose to share.
- **Lesson book**: every page the teacher has given, newest first, with drafts marked. "New lesson" is the main button.
- **Teacher notes**: private notes only the instructor sees (what we covered, what to try next week). Never shown to the student.
- **Practice**: what the student marked done and how long they practiced, if they log it (later phase).

### Practice history (built Dec 18, 2026)

Teachers see what each linked student did on the fretboard map since their last lesson: time per day, songs and custom charts (key, top tempo, time playing with the band), keys and positions on the map, and where the time went. Students see the same on `/practice.php`.

- **Recorded in our own database, not Google Analytics** (Google's terms forbid identifying people there). `chord-map/index.php` sets `window.IA12_PRACTICE` for an approved, logged-in student only; the "practice history" block in `chord-map/app.html` sends a note to `api/practice.php` about every 30 seconds of real use (tab visible and a tap or key in the last 90 s, or the band playing). Rows go to `practice_beats` and are deleted after 13 months. Never typed or spoken words.
- **Links:** an admin links students to teachers on `/admin/teachers.php` (`teacher_students`). Later: a join code the teacher makes and the student types into their account (Will's idea).
- **Teacher pages:** `/students.php` (list, last 7 days) and `/students.php?id=` (one student; teacher sets the last lesson date; ranges since last lesson, 7, 14, 30 days). Report code: `app/practice-report.php`.
- **Admin "View as":** the View as button on `/admin/accounts.php` (Approved tab) shows the site as that teacher or student sees it, read-only (`view-as.php`, `viewing_as()` and the POST guard in `app/bootstrap.php`). A bar on every page and in the map says who you're viewing as, with Back to admin.
- **Admin "Work as" (Dec 18, Will's ask):** an admin-only switch (fretboard map Settings > Admin: work as, the Admin page, and the bar at the top while switched) between **Me (admin)**, **Test teacher** and **Test student**. Those two accounts are made on first use (`test_account()` in `app/bootstrap.php`, `users.is_test`), linked to each other, and can't be logged into. Unlike View as, saving works: write and publish lessons as the test teacher, open them and tick practice as the test student (whose practice is logged too).

### Lesson book (built Dec 18, 2026)

- **Teacher:** `/students.php?id=` > **Lesson book** > **+ New page** opens `/lesson.php`, a paper-style page in edit mode. Modules: Notes, Chords, Voicings, Changes, Tune, Practice item, Video or link (`LESSON_MODULES` in `app/lessons.php`). **Publish** shows it to the student; **Save draft** keeps it private; a published page can be updated or moved back to drafts. The teacher's list shows whether each page has been read.
- **Student:** a **Lesson book** tab in the fretboard map's section switch, only for a student linked to a teacher (`chord-map/index.php` adds `chord-map/book.js`). Pages are tabs, oldest to newest left to right, newest open, a dot on new or updated pages. Chords and Changes open in Songs as a chart the band plays (built through the map's iReal reader); Tune opens a songbook tune or an iReal Pro link; grips draw as diagrams and play when tapped; practice items tick off. The book checks `api/lessons.php?v=1` every 30 seconds while visible, so a published page appears within about 30 seconds. Voice: "open my lesson book".
- **Since last lesson:** ticked practice items show at the top of the teacher's student page, in the same date range as the practice report.
- The map exposes `window.IA12_MAP` (end of the main script in `app.html`) for `book.js`.

### Lessons with lesson voicings (Dec 19, 2026)

Will's case: his teacher gave him Tenor Madness with exact rootless grips (Bb13, Eb9, F9) that the Songs tab couldn't show.
- The tab is now **Lessons** (Map, Custom charts, Songs, Practice, Lessons), for every approved account that isn't a teacher. Pages are tabs by **lesson date** (`lessons.lesson_date`; the teacher sets it on `/lesson.php`).
- The **Tune** module takes optional grips, one per line (`Bb13: 6 x 6 7 8 x`), and the key they're written in. "Open in Songs with these grips" puts each grip on the matching chord of the tune (same place in the key and same quality, else same family so a 13 grip lands on a 7 chord, else same root), on every bar, on the cards and the neck. The band and play-along work as usual.
- Grips are per chord, saved in the map's `state.sgrip` (per song) and move with the key by semitones. Picking another shape on a card switches that chord off the grip; **Back to lesson grips** restores them all.
- **My grip** on every song card opens a fret grid to tap any grip. **Save to Lessons** (song header) saves the tune, tempo and grips as the student's own lesson (`teacher_id = student_id`, shown "Added by you", deletable), for students whose teacher isn't on the site.
- The hard-coded Dec 16 "Lesson" chord type in the map shows only to admins now (`OLD_LESSON`).
- Dec 19, later: Lessons opens on a list (rounded rows: date, title, overview, chips for chords, play-alongs and practice done); tap a row for the page, "All lessons" goes back. Grip diagrams show scale degrees by default; a grip line can add the unplayed root as "(E6)" (dashed R) and finger numbers after "|"; the teacher picks degrees, fingers or both per module. The Changes module takes grips too and opens the student's own imported copy of the tune when its heading matches. The test student gets a sample lesson (Will's Dec 16 sheet + Tenor Madness, `seed_test_lesson()` in app/lessons.php).
- Next (Will, Dec 19): make it very easy for a teacher to add things to a lesson, likely by voice; Will will collect use cases from his lessons.

- Not yet: templates and send to several students, Scale or position module, private teacher notes, membership gate for students (with Stripe), instant push.

### Writing a lesson

A lesson page is built from **modules** the teacher fills in. The editor is the lesson page itself, in edit mode, so the teacher sees exactly what the student will see.

**Will is designing the teacher and student modules with an instructor**, so the list below is a starting point to react to, not the final set. The build should make adding a new module type cheap: each module is a small, self-contained piece with its own edit form and its own student view, stored as JSON.

| Module | What the teacher enters | What the student gets |

|---|---|---|
| **Notes** | Free text, with simple bold, lists and links | Text on the page |
| **Chords** | Chord symbols, typed (`Bb7`, `Ebmaj9`, `F13`) or picked from the chord map | A row of chord cards; tapping one shows it on the neck in a CAGED box |
| **Voicings** | Exact grips: picked on a fretboard or copied from what the chord map is showing, with a label ("9th, root on the 5th string") | Grip diagrams like today's Lesson row, playable, movable to any key if the teacher allows it |
| **Changes** | A progression in bars, typed like a chart or built with the existing progression editor; optional key, tempo and style | A small chart that plays with follow-along (and the band, once built) |
| **Tune** | A tune from the library or an iReal link, with the key, tempo and form to work on | A tune card; tapping it opens the chart, ready to play |
| **Scale or position** | Key, scale or mode, and CAGED shape(s) | A mini neck; tapping opens the chord map set to it |
| **Practice item** | A task with optional tempo goal and minutes ("Walk the bass line at 120, 10 min a day") | A checkbox the student ticks, with a tempo nudge |
| **Link or file** | A YouTube or other URL, or a PDF or image upload | A link or a thumbnail |

Other editor features:

- **Save** publishes to the student at once. **Save as draft** keeps it hidden. Editing a published lesson updates it in place; the student sees a small "updated" mark.
- **Send to several students** or to a group, and **save as template** so a teacher can reuse "Lesson 3: shell voicings" for every new student. Each student gets their own copy, so later changes for one student don't touch the others.
- **Copy from the chord map.** Whatever the chord map shows (a chord, a grip, a progression, a song in a key) gets an "Add to a lesson" button, which is the fastest way to fill a page.
- Re-order and rename tabs; archive old lessons so the book doesn't grow forever.

## The student's side

- A **Lesson book** entry in the app's main menu, near Settings (as the roadmap already said). With one instructor it opens their book directly; with several it first lists books by teacher.
- The book shows lessons as **tabs** across the top (on a phone, a swipe-able row of tabs plus a list), newest lesson open by default.
- **The page looks like paper.** It uses the Lead sheet colors (maple paper `--bg`/`--surface`, rosewood ink) even when the rest of the app is in Night session, but dimmed a little at night so it isn't a white flash. A thin page edge and shadow, a header with the lesson title, date and teacher's name, and chord symbols set in the real-book chart font (Oswald, as in the chord map's chart). No fake handwriting, no stock textures: it should read like a clean, printed lesson sheet.
- Every module is live: chords show on the neck, voicings and changes play, tunes open in the player, practice items tick off.
- New and updated lessons get a dot on the tab and on the Lesson book menu entry. Later, a phone notification ("New lesson from Will").
- **Print or save as PDF** for students who want real paper.
- The book also works offline in the app (it is cached on the device), since lessons happen in rooms with bad Wi-Fi.

## Classes and ensembles (Will, Dec 19)

Will's ask: an instructor starts a **class** tied to several student accounts. When the group plays a piece together, each student has a device in front of them, synced to the instructor. The instructor loads the piece once for the whole ensemble; the app follows where the group is and **turns the pages** for them; each student writes their own notes on their copy the way players mark sheet music. All of it by voice as much as possible (site rule, `docs/STYLE-GUIDE.md`, "Voice first").

**Status: planned.** Nothing built. Will (Dec 19): start with small combos and jam sessions, chord charts only.

### How a class runs

- **Set up:** the teacher makes a class ("Jazz band, Tuesdays") and adds students from their list or with a class code shown on screen. Each student gets a part (guitar, bass, piano, trumpet...).
- **Start:** the teacher says "start class" or taps it. Students' devices show "Your teacher started Jazz band" and join with one tap (or join automatically if they're in the app).
- **Load:** "load Blue Bossa", "load the concert piece". Every device opens it, each showing **its own part** (the chart for rhythm players, the written part for horns once scores exist), in the student's own key and clef (a B♭ trumpet sees it transposed).
- **Rehearse by voice:** the teacher says "from letter B", "from bar 33", "tempo 120", "count us in", "stop", "again from the pickup". Everyone's device jumps there, counts in together and plays the click or band if wanted.
- **Following along and turning pages:** see below.
- **End:** "end class". Each student keeps the piece and their notes in their Lessons.

### Following where the group is

Three ways, from simplest to hardest:

1. **The conductor's clock (first).** When the teacher counts in, every device starts the same clock at the same tempo, and pages turn half a bar early, on time, on every stand. Rubato, fermatas and stops: the teacher says "hold", "go on", or taps a bar to move everyone there.
2. **Listening (next).** One device (the teacher's, by default) listens to the room and follows the music against the chart, the way Play along finds the beat (`docs/PLAY-ALONG-PLAN.md`), and corrects the clock when the band speeds up or slows down. A full band is harder to follow than one recording, so this starts with charts and steady grooves.
3. **Each student's own place (later).** A student practising alone gets page turns from their own device listening to them, which also feeds timing grades (`docs/LEARNING-SUITE-PLAN.md`).

Two-page view on tablets and computers turns one page at a time so the next is always showing. A student can always turn back by swiping, tapping or saying "back a page" without losing the group.

### Notes on your own copy

- **Pencil or finger:** draw on the page (Apple Pencil on iPad), with an eraser and a few colours. Notes stay attached to their bar, so they stay put when the page is resized or transposed.
- **Markings:** a palette of the usual ones: breath, bowing, fingering, dynamics, "watch", glasses, cut, a circled bar, text.
- **By voice:** "note on bar 12: crescendo", "circle bar 20", "mark watch the conductor at letter C", "clear my notes on this page".
- **Whose notes:** your own notes are private to you. The teacher can add notes for the whole section or one student ("everyone: breath here"), shown in the teacher's colour. Students can hide or show each layer.
- Notes are saved to the account (persistent state rule) and kept when the class ends.

### What it needs

- **Live sync under a second.** The 15-second check used by Lessons is too slow for page turns, so classes are where step two of "Real-time updates" above starts: a hosted real-time service (Ably or Pusher) carries "start", "load", "jump to bar 33", "count in at 120" and clock ticks. Shared hosting can't hold open connections itself. Check the free tier covers a class of thirty; record the choice and cost in `docs/OPERATIONS.md`.
- **The same clock on every device:** each device measures its offset from the server's time when it joins, so a count-in starts together within a few milliseconds; Bluetooth speakers add delay and should be avoided for the click.
- **Parts and scores.** Charts work today. Written parts for horns and voices need the notation and scores work in `docs/LEARNING-SUITE-PLAN.md` (part 4), plus PDF upload for the school's own sheet music, kept private to the class (the school owns the right to copy what it bought; we never publish it).
- **Classroom life:** school Wi-Fi blocks some services, so test there; a "Lock to class" option so students can't wander off during rehearsal; join works on cheap tablets and older iPads.
- **Students under 13** (school bands often are): this hits the open COPPA question below; classes for under-13s would need school or parent consent.

### Build order

1. Sessions (jam rooms) and classes for small combos: code or QR to join, call a tune, everyone on the same chart in their own key, jump to a bar by voice. Real-time service in, free tier.
2. The conductor's clock: synced count-in and page turns.
3. Personal notes (pencil, markings, voice), then teacher note layers.
4. Parts per instrument and transposition, PDF upload; then listening to follow the room.

### Will's answers (Dec 19)

- **Small combos first.** School bands would be great later, but most players won't have a device big enough to read a full page of music on a stand.
- **Chord charts are enough to start.** Written parts wait for scores.
- **Jam sessions too:** local jazz jams where people meet, open the app, start or join a "session", and anyone can call tunes from their songbook (below).
- **Paid service is fine once classes are in use; start on the free tier.**

### Jam sessions ("rooms")

Not only teachers: **anyone** can start a session at a jam, rehearsal or gig.

- **Start:** "start a session" (or a button). The app shows a short code and a QR code ("Session 4F7K"); it stays open while someone's in it, and closes a few hours after everyone leaves.
- **Join:** scan the QR code, type the code or say "join session 4F7K". A session name ("Tuesday jam at Joe's") helps people find the right one. No friend request needed; a session is open to whoever has the code, and the starter can remove someone or lock it.
- **Call a tune:** anyone in the session says "call Blue Bossa", "call All the Things in A flat" or picks from their songbook. Everyone's device shows the chart, in their own instrument's key (B♭ and E♭ players see it transposed). A **queue** ("up next: Autumn Leaves, then Blue Monk") lets people line tunes up. The starter can make calling host-only.
- **Shared tunes:** a tune from someone's own songbook (My songs, iReal imports, photo charts) is sent to the session as a chart, so everyone can read it during the session; afterwards it's gone unless the owner shares it (song library rules, `docs/SONG-LIBRARY-PLAN.md`).
- **Playing:** "count it off at 200" starts the shared clock; page turns and "from the bridge", "last chorus", "take it out" follow the same conductor's-clock design as classes. Solo order on screen is a nice extra ("Sam, then Ana, then trading fours").
- **Free and paid:** sessions are a good free hook (a jam full of people seeing the app). Joining stays free; starting sessions with more than a handful of people, or saving a session's set list, can be a paid feature once the real-time service costs money.

A teacher's class is a session with a teacher in charge: the same code underneath, plus the class list, student parts and teacher note layers.

## The tune library (Real Book / iReal style)

The tune library is the same song store the iReal plan builds (its phase 4 `songs` table), seen from three places:

1. **Built-in tunes** we write ourselves (today's `SONGS`, changes only).
2. **My tunes**: what the student imported from iReal Pro or wrote in the chart editor.
3. **Books from my teacher**: collections an instructor shares, such as "Jazz standards, year 1" or "Blues in all twelve keys". A book is a named, ordered list of tunes; the teacher can share it with one student, a group, or all their students, and assign tunes from it in lessons.

Each tune opens in a chart view (the real-book-style grid the chord map already draws, extended for multi-chord bars and repeats per the iReal plan), with key and tempo controls and the backing band.

What we ship and what we don't:

- **Chord changes** generally aren't protected by copyright, so changes-only charts are fine to store and share.
- **Melodies and lyrics are.** The published Real Books are licensed collections (Hal Leonard), and the old "fake books" were never legal. We don't host melodies of copyrighted tunes, and we don't bulk-load anyone's forum playlists. Teachers share their own changes charts; members import their own iReal files. Public-domain tunes (traditional, pre-1930) could later carry melody.
- This isn't legal advice; a short check with a lawyer before a public launch covers this and the iReal points together.

## Real-time updates

Bluehost shared hosting can't keep long-lived connections (WebSockets) open, so "real time" is done in one of two ways. Both start from the same save:

1. The instructor presses Save. PHP writes the lesson to MySQL and bumps a `book_version` number for that student.
2. **Step one: quick check (no new services).** While a student has the app open, it asks a tiny endpoint, `/api/book.php?v=<version>`, every 15 seconds, and again whenever the app comes back to the screen. The answer is "no change" (a few bytes) unless the version moved, in which case it fetches the changed lessons. A student sees a new lesson within about 15 seconds, and the server load is trivial at our size. The endpoint sends `Cache-Control: no-store` so the edge cache never serves an old answer.
3. **Step two: instant push.** When we want it under a second, PHP also sends a one-line "book changed" message through a hosted real-time service ([Ably](https://ably.com/docs/platform/pricing/free) or [Pusher](https://pusher.com/channels/pricing), both with free tiers and simple HTTP calls from PHP, no server to run). The app listens and fetches at once; the 15-second check stays as a backup.
4. **Notifications** when the app is closed: web push for the installable web app and Apple/Google push through Capacitor for the native app, sent on Save. This comes with the app work.

Recommendation: build step one first. It meets "as soon as they save it, it's there" for a student who is looking, and adds no accounts or cost.

## Data model (MySQL)

```
users            + role ENUM('student','teacher','admin'), status ENUM('pending','approved','declined'),
                 display_name, instrument, approved_at, approved_by
studio_links     id, instructor_id, student_id, status ('invited','active','ended'),
                 invite_email, invite_token_hash, created_at, ended_at
student_groups   id, instructor_id, name            group_members (group_id, student_id)
student_profiles instructor_id, student_id, level, goals, lesson_slot, private_notes
lessons          id, instructor_id, student_id, title, position, status ('draft','published','archived'),
                 body JSON, created_at, updated_at, published_at, seen_at
lesson_templates id, instructor_id, title, body JSON
book_versions    student_id, instructor_id, version    -- bumped on every publish or edit
practice_log     id, lesson_id, module_id, student_id, done_at, minutes, tempo   (later)
songs            (from the iReal plan) + owner_id, visibility
song_books       id, owner_id, title     song_book_items (book_id, song_id, position)
song_book_shares (book_id, student_id or group_id)
```

A lesson's `body` is JSON: a list of modules, each with a `type`, an `id` and its data. Chords and changes are stored the way the chord map already stores them (scale degree, accidental, quality, color, length in beats) plus the written symbol, so they transpose. Voicings are stored as fret arrays like today's `LESSON`. Every read and write checks that the instructor and student are actively linked, and private notes are never sent to the student's app.

## Subscription

**Decided by Will (Dec 18): instructors use it free, and students pay the regular membership.**

What that means in practice:

- **Instructor accounts are free** and include the full app (chord map, tune library, band), since teachers need the tools to write lessons and to play along in lessons.
- **Students need an active membership** to open their lesson book and the tools on its pages. A linked student without one sees their lesson tabs and titles, with a "Join to open your lessons" button, so the teacher's invite leads straight to sign-up. A free trial (Stripe supports trial days on the same price) makes the first lesson painless.
- **Instructor status is granted, not self-served.** Because a teacher account is free, anyone could call themselves a teacher to get the app for nothing. So at first Will (or Claude, on Will's request) turns instructor on by hand. Later, a "Teach with In All Twelve" application that Will approves, or a rule such as "stays free while you have at least one paying student".
- **Teachers bring members.** Optional later: a teacher invite link that carries a discount for the student, or a referral reward for the teacher, both of which Stripe coupons and promotion codes cover.
- **Billing stays simple:** one membership price, the one we already planned. No Teacher price or seat counts to build.

## The app

- One app for everyone. The instructor tools appear when the account's role is `instructor`: a **Students** tab beside the Lesson book, Chord map and Songs.
- The student side is phone-first. The editor works on a phone but is designed for a tablet or laptop, where teachers sit during lessons.
- The same pages run on the website and in the installable app; the Capacitor wrap adds push notifications and offline caching, as planned for the band engine.

## Build phases

1. **Teacher and student logins with approval.** Add `role` and `status` to `users`, the "I'm a teacher / I'm a student" choice on sign-up, the waiting-for-approval page, an email to Will on each sign-up, and an admin page to approve, decline and change roles. The chord map and other tools then require an approved login. **Built Dec 18:** `/admin/accounts.php`, `account_columns()` in `app/bootstrap.php`.
2. **Linking and server-stored books.** `studio_links`, `lessons` and `book_versions` tables, the invite flow, PHP endpoints to read a book, and the 15-second check. The hard-coded `LESSON` grips become the first voicings module.
3. **Teacher screens.** Built from the module designs Will and the instructor settle on. Student list, student profile with private notes, the lesson editor with the first modules (notes, chords, voicings, changes, practice item), drafts, Save to publish, templates, send to a group.
4. **Tunes in lessons.** Needs iReal plan phases 1 and 4 (import and the `songs` table). Tune modules, assigning a tune with key and tempo, and playing it with follow-along, then with the band when that lands.
5. **Tune books.** Shared song books from instructors, the library screen with built-in, mine and from my teacher.
6. **Membership gate on lesson books**, once Stripe is on: the "Join to open your lessons" screen and a trial.
7. **Instant push and notifications**, practice log, and the app wrap.

## Open questions for Will

1. Is this first for your own students (you as the one teacher), or for any teacher who signs up? Approval by hand works for both, but it decides how soon we need teacher invite links and studio pages.
2. Will any students be under 13?
3. Should the paper look stay light even at night, or follow the app's dark theme?
4. Should we build phase 1 (teacher and student logins with your approval) now, while you and the instructor design the modules?
