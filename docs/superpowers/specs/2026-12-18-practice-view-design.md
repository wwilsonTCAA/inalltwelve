# Teachers see their students' practice: design

Approved by Will, Dec 18, 2026.

## Why

A teacher should be able to log in before a lesson and see, at a glance, what each of their students worked on since the last lesson: how long they practiced, which songs they played (key, tempo, time), and what they worked on in the fretboard map. Will, as admin, also wants to see the site as a teacher or a student sees it.

## Goals

- Admin "View as": see any approved teacher's or student's pages exactly as they do, read-only.
- Admin assigns students to teachers (for now; teacher-made join codes later, Will's idea).
- Record practice for logged-in students in our own database.
- Teacher "My students" page: list, then one student's summary since the last lesson (or the last 7 days).
- Students can see the same summary of themselves, and the privacy page says what is kept.

## Non-goals / anti-goals

- Not Google Analytics: Google's terms forbid identifying data there, and the privacy page promises member song titles never go to GA. Nothing in this feature goes to GA.
- Never record what people type or say.
- Nothing recorded for visitors who aren't logged in, for teachers, for admins, or while an admin is viewing as someone.
- No teacher invite codes or lesson book yet (docs/INSTRUCTOR-PLAN.md phase 2).

## Approaches considered

1. **GA per user (User-ID + Data API):** rejected; identifying data in GA breaks Google's terms and our privacy page, and GA's reporting lag and sampling make "this student this week" unreliable.
2. **Our own database, heartbeat rows (chosen):** while a logged-in student's map is open and in use, it sends a small note every 30 seconds: active seconds, section, song/key/tempo, whether the band is playing, instrument and map key. The teacher page adds these up. Cheap, exact, private.
3. **Our own database, event rows only (song played, section opened):** simpler, but can't give honest time-on-task.

## Design

- `practice_beats` (user_id, at, seconds, section, instrument, song, song_key, bpm, playing, focus). Created on first use. Kept 12 months.
- `teacher_students` (teacher_id, student_id, last_lesson DATE NULL, created_at). Admin page `/admin/teachers.php` adds and removes links.
- `api/practice.php`: POST only, logged-in approved student, not viewing-as; caps seconds at 60 per note and rate-limits.
- Chord map: `chord-map/index.php` adds `window.IA12_PRACTICE=1` only for a real logged-in student. A separate watch-only block in `app.html` counts active time (tab visible and a tap/key in the last 90 s, or the band/follow playing) and sends the note.
- "Active" means used, so an idle open tab doesn't count.
- `/students.php` (teachers; admins see all links): list of students with last practice and time in the range; `?id=` shows totals per day, songs (key, top tempo, minutes, minutes playing), map work (key + section), sections. Teacher can set "Last lesson" date; range = since last lesson, else last 7 days, with 7/14/30-day switches.
- `/practice.php`: a student's own summary, same view.
- View as: POST `/view-as.php` sets `$_SESSION['view_uid']`; `current_user()` returns that user while the real user is still an admin. All other POSTs are refused while viewing. A bar on every page and in the map says "Viewing as X · Stop". Logging out ends it.
- Privacy page gets a "Practice history for your teacher" section; the student's account page links to "My practice".
