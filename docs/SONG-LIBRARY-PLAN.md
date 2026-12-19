# Song library and sharing: plan

Status: first step built Dec 18, 2026; the rest is plan. Written Dec 18, 2026.

**Built (Dec 18):** `chord-map/songbook.js` holds the first 50 tunes (8 practice forms, 30 jazz standards, 12 pop/soul/blues; list in the project files at `songbook/first-50-draft.md`, with Knockin' on Heaven's Door in place of Peg). Charts are written in iReal chord text, read by `ireal.js` at load, and play with the band; each has **Open in iReal Pro**. The Songs tab shows the whole songbook with a count, pickers for style, key, form and level (each option shows how many tunes it leaves), sort by title, style, key, level or year, and Clear filters. "Load up <title>" by voice or typing now finds songbook and My songs tunes too. All 50 are drafts (`checked: ''`) until Will or a teacher plays them through. Not built yet: Keep (+), auto-keep, account sync, sharing.

**Song library drawer (Dec 18, Will's ask):** the tune boxes are gone. The Songs tab shows one line, the **Song library** button and the tune that's loaded. The button opens a drawer (right side on desktop, bottom sheet on phones) with search, the four filters and a plain table: Title (with composer), Style, Key, BPM, Form, Level. Tap a column heading to sort, tap again to reverse; tunes without a value sort last. Tap any row to load the tune and close the drawer; Enter in the search box loads the first match; "open the song library" works by voice. Each tune's key (Song key picker on the tune) and tempo (the Tempo control) are remembered per tune on the device (`iat-song-prefs-v1`); the table shows your values in the accent color, sorts by them, and "Back to original key and tempo" undoes them. Tempos are typical performance tempos we chose. Roadmap item 11 in `docs/ROADMAP.md`. Builds on `docs/IREAL-PLAN.md` (import, My songs, band), `docs/INSTRUCTOR-PLAN.md` (students, tune books) and `docs/VOICE-PLAN.md` (commands).

## Goal

Will (Dec 18): iReal Pro makes charts painful to share. We want a Songs section where a member finds the tune they want, gets it into their account and starts playing in as few taps as possible, and can pass it to someone else just as easily, by voice too.

The target, counted from the Songs tab:

| Task | Taps |
|------|------|
| See everything in the library, filtered by style or key | 1 per filter |
| Find a tune and start playing it | Type 2 to 4 letters, tap the tune (it opens ready to play) |
| Keep it in my account | 1 (the + on the row, or it is kept automatically once played) |
| Share a tune with anyone | 2 (Share, then the app in the phone's share sheet) |
| Share a tune with my student | 2 (Share, then the student's name) |
| Open a tune someone shared with me | 1 (the link), plus 1 to keep it |
| By voice | "Add Autumn Leaves", "Share this with Sam" |

## Can we host the charts from forums.irealpro.com?

Short answer: **not as a bulk copy.** We should not scrape the forum and republish its charts on our site. This is our reading, not legal advice; a short call with a music or IP lawyer is worth it before we host any library of copyrighted songs at scale.

What we checked:

- **Who owns the forum posts.** The forum's [terms and rules](https://forums.irealpro.com/help/terms/) say the poster "retain[s] copyright over the Content" and grants the forum's providers a license "to use, publish, or re-publish your Content in connection with the Service." That license is to them, not to us. Each chart belongs to the member who typed it, and nothing on the forum licenses other sites to republish them. The terms also bar content that "risks copyright infringement," and the forum asks for no lyrics or melodies ([glossary post](https://forums.irealpro.com/goto/post?id=57039)).
- **What iReal's own staff say.** Charts on the forum are "chord charts only", no melodies, lyrics or lead sheets, and are free for iReal users to download ([staff reply](https://forums.irealpro.com/threads/does-ireal-pro-come-with-any-jazz-charts.10261)). Staff agreed that chord progressions aren't copyrightable, and say their audio backing tracks may be used with credit ([staff reply](https://forums.irealpro.com/goto/post?id=64836)). Neither is permission to mirror the forum.
- **Chord changes and copyright.** US courts treat common chord progressions and harmonic rhythm as building blocks no one owns. The 2024 Second Circuit ruling in the *Thinking Out Loud* case held that combination unprotectable ([opinion](https://law.justia.com/cases/federal/appellate-courts/ca2/23-905/23-905-2024-11-01.html)). So a changes-only chart of a tune is low risk, which is why iReal, our built-in Songs and the instructor plan all stay changes-only. Melodies and lyrics are protected; we never host them for copyrighted songs.
- **The composer's side.** A tune's title, composer and changes are facts we can show. The composition itself (melody, lyrics) stays the publisher's. Playing our own generated backing band over changes in a private practice app is not a public performance of the song.
- **iReal Pro's name.** "iReal Pro" is Technimo's trademark. We keep using it only to describe compatibility ("Paste from iReal Pro"), never in a product or section name, and never imply we're endorsed.
- **The practical risk** is less a lawsuit over chord changes and more: forum members and iReal's team seeing their community's work rehosted behind our paywall, takedown requests we have to process one by one, and a broken relationship with the app our members already use. A bulk scrape would also go stale and carry the forum's typos and duplicates.

So the forum stays the forum. We make it effortless to bring a song **from** it, and we build a library of our own.

## The plan: four sources, one search box

The Songs tab gets one search box that searches everything the member can open, in this order:

1. **My songs**: what they imported, wrote, or kept from the library (today's `iat-my-songs-v1`, synced to their account).
2. **From my teacher / Shared with me**: tune books and songs other people sent them.
3. **In All Twelve songbook**: our own library, open to every member.
4. **Find more on the iReal Pro forum**: if nothing matches, the last row searches the forum for them (opens the forum's search in a new tab). From there one paste brings the tune in.

### A. Our own songbook (the main answer)

A library of changes-only charts **we write ourselves**, shipped as data in the repo (`chord-map/songbook/*.json`, one file per tune, the same song model as imports). Written from our own knowledge of the changes, not copied from forum posts or Real Book pages.

- **What goes in first.** About 150 to 250 of the most-played tunes: jazz standards, blues forms, bossas, a set of pop/rock/worship progressions guitar students ask for, and practice forms (rhythm changes, minor blues, ii-V cycles in all twelve keys). Claude drafts each chart in our format; Will, or a teacher he trusts, checks them in batches with the band playing. Each chart records who wrote and checked it.
- **Public-domain tunes.** In the US, compositions published in 1930 or earlier are public domain now, and 1931 joins on Jan 1, 2027 (*All of Me*, *As Time Goes By*, *Dream a Little Dream of Me*). Those, plus traditional tunes, can later carry melody and lyrics too. Everything else stays changes only.
- **Why this is better than a mirror.** Charts are consistent (one style, correct forms, tested against our band), searchable by key, style, composer and progression, and they're ours to improve.

### B. One-step import from the forum (already mostly built)

The Songs tab already has **Paste from iReal Pro**, ⌘V anywhere, and drag-and-drop of HTML exports (PR 30). Add:

- **Share target in the app.** When the app is installed (web app now, Capacitor app later), it registers as a share target, so on a phone: long-press the song link on the forum, Share, In All Twelve. It opens straight into that song, saved. That's the iReal-forum-to-playing path in three taps, without copying anything.
- **Playlist links** (several songs in one link) import as a set, with a "Keep all" button.
- Imports are the member's own copy on their own account, like saving a file. We don't publish them.

### C. Members' public charts (later, optional)

Members who wrote a chart themselves (in the chart editor, or their own iReal chart) can tick **Share with everyone**. On publishing they confirm they wrote it and grant us a license to show it to members (and pick CC BY or CC0). Then:

- A "Report this chart" link on every public chart, and a takedown process. Register a DMCA designated agent with the US Copyright Office (small fee, renewed every 3 years) before this goes live, so the safe harbor applies.
- Public charts show the author and a "checked" badge once we review them; unchecked charts rank below the songbook.
- This needs the `songs` table and accounts first, so it comes last.

### D. Teachers' tune books

Already in the instructor plan: a teacher shares a named list of tunes ("Jazz standards, year 1") with one student or all of them. They show under **From my teacher**. No change here, except that books can hold songbook tunes by reference.

## Browse and search

Will (Dec 18): search matters, but members also want to **see what's in there**: how many tunes, which ones, and narrow them down by style, key and the other ways players look for tunes. So the songbook opens as a browsable library, with search on top of it, not a bare search box.

### The library screen

- **Header with counts:** "Songbook · 212 tunes", plus "My songs · 34" and "From my teacher · 12" as tabs or a segmented switch. Every filter shows its count before you tap it ("Bossa 18", "Minor key 41"), so a member always knows how much is there.
- **The full list, always visible.** With no search and no filters you see every tune, A to Z, with a letter rail on the side for jumping. Each row: title, composer, style, key, time signature and tempo, a **Play** triangle and **+**.
- **Sort by:** title, composer, style, key, tempo, year, most played (by members), recently added.
- **Shelves above the list** (for browsing, not searching): Most played, New this month, Start here (easy forms for beginners), Blues in all twelve keys, Rhythm changes, Bossas, Ballads, Jazz waltzes. Each shelf opens as a filtered list.

### Filters

Chips under the search box; each opens a short picker with counts, several can be combined, and the active ones show as removable chips ("Bossa ×", "Key F ×"):

| Filter | Values |
|--------|--------|
| Style | Swing, Ballad, Bossa, Latin, Waltz, Blues, Funk, Rock/pop, Even 8ths, Country/folk, Gospel/worship, Gypsy jazz (mapped to our band grooves) |
| Key | Any of the twelve, major or minor; "Any key I can transpose to" is always true, so this filters by the written key |
| Form | 12-bar blues, minor blues, AABA 32, ABAC 32, rhythm changes, 16-bar, through-composed |
| Time | 4/4, 3/4, 6/8, 5/4, 12/8 |
| Tempo | Slow, medium, up, with a bpm range slider |
| Level | Beginner, intermediate, advanced (by number of chords and key changes) |
| Harmony | Contains a ii-V-I, minor ii-V, tritone subs, modal, key changes, specific chord (`Eb7`, `F#ø`) |
| Era / composer | 1920s to now by decade, and a composer list |
| Source | Songbook, Mine, From my teacher, Public domain (can show melody later) |

- **Filters and search combine:** typing "parker" with Style = Blues gives Charlie Parker blues heads.
- **The URL keeps the filters** (`/songs?style=bossa&key=F`), so a filtered list can itself be shared or bookmarked, and a teacher can send "all medium-swing tunes in Bb".
- **Voice uses the same filters:** "show me bossas in F", "slow ballads", "blues tunes for beginners".

### Search

One box, results as you type (under 50 ms on the device):

- Matches title, composer, style, key, tags (blues, bossa, rhythm changes, ballad, waltz) and progressions: typing `Eb7`, `ii V I` or `minor blues` finds tunes that use them. Fuzzy and forgiving ("autum leafs", "all the things").
- Tapping a row opens the tune in the chart view **ready to play** with the band; Play starts it. A tune played for more than 30 seconds, or opened twice, is kept in My songs automatically (with a small "Kept in My songs, Undo" caption), so most people never need the +.
- The songbook index (title, composer, style, key, form, tempo, level, tags and a chord summary for each tune; tens of KB for a few hundred tunes) ships with the app and caches offline, so browsing, filtering and search all run on the device with no network; chart files load on open.

### Data each tune needs for this

Every songbook chart carries: `style`, `key`, `mode`, `time`, `bpm`, `form`, `level`, `year`, `composer`, `tags[]`, and a derived `harmony` summary (which progressions and chords appear) computed when the index is built. Imports get the same fields from the iReal link where they exist and from analysis of the chords where not.

## One-tap add and account sync

Builds the iReal plan's phase 4:

- **Tables** (in `app/schema.sql`):
  - `songs` (id, owner_id or NULL for songbook, title, composer, style, key, time, bpm, chart JSON, source, visibility private/shared/public, license, checked_by, updated_at).
  - `user_songs` (user_id, song_id, added_at, last_played, key/tempo/groove overrides). Keeping a songbook tune stores a reference, not a copy, so our fixes reach everyone.
  - `song_shares` (code, song_id or snapshot JSON, from_user, to_user nullable, created_at, opened_at).
- **Endpoint** `api/songs.php`: list my songs since a timestamp, add (by songbook id or chart JSON), remove, update overrides. Logged-in members only, CSRF token as on the other forms.
- **Sync rule:** the device keeps its `localStorage` copy so the app works offline and opens instantly. On sign-in and every few minutes while open, it sends changes made since the last sync and pulls newer ones; last edit wins per song. On first sync, songs already on the device are uploaded, so nothing imported so far is lost.
- **Limits:** a generous cap per member (say 5,000 songs) to stop abuse on shared hosting.

## Sharing in as few taps as possible

Every tune and every list gets a **Share** button on its chart and on long-press of its row.

1. **Share sheet first.** Share opens the phone's own share sheet (Messages, WhatsApp, Mail, AirDrop) with a short link like `inalltwelve.com/s/k7Q2` and the text "Autumn Leaves, in G minor, on In All Twelve". Two taps. On a computer, it copies the link and says so.
2. **People you play with, on top.** Above the share sheet button, the member's students (for teachers), their teacher, and the last few people they shared with appear as round chips. One tap on a chip shares to that person inside In All Twelve: it lands in their **Shared with me** with a notification dot, and for a student it can go straight into their lesson book.
3. **What the link opens.** Signed-in member: the tune opens ready to play, with **Keep** (one tap). Not a member: a public preview page with the title, composer, key and the changes grid (no band, no other tools), and "Join to play it with the band", which returns them to the tune after sign-up. That page is the growth loop iReal never built.
4. **What the link carries.** A songbook tune links by id. A member's own import is shared as a snapshot of that one chart, from them to the people they choose, like sending a file. Shares of their own charts are not listed or searchable publicly.
5. **Lists too.** A whole set list or book shares the same way, and opens as a list with **Keep all**.
6. **Back to iReal Pro.** Every chart gets **Open in iReal Pro**, which writes an `irealb://` link from our chart, so a member can send a tune to a friend who only has iReal. We already read the format; writing it is the same steps in reverse.
7. **In person.** Share also shows a QR code, for the teacher handing a tune across the room.

## Voice

New commands for `docs/VOICE-PLAN.md`, handled by the same on-device grammar:

| Say | Does |
|-----|------|
| "Add Autumn Leaves" / "Get me Autumn Leaves" | Searches all four sources; if one match, keeps it and opens it ready to play; if several, shows them as numbered chips ("Say one or two") |
| "Play Blue Bossa" / "Load up Blue Bossa with the chart" | Opens and starts it (exists today for built-in songs; extends to the whole library) |
| "Find a bossa in F" / "Find minor blues" | Runs the search with those filters |
| "Share this with Sam" | Matches Sam among students, teacher and recent people; caption "Sharing Autumn Leaves with Sam Lee… Undo" for 5 seconds, then sends |
| "Share this" | Opens the share screen with the link ready (a browser won't open the phone's share sheet without a tap, so the big Share button is waiting; one tap) |
| "Send this to my students" / "Share this set list with the Tuesday group" | Shares to all students or a group, with the same Undo window |
| "Remove this song" | Removes from My songs, with Undo |

Sending to another person is outward-facing, so voice shares always show who it's going to and wait 5 seconds with Undo before sending; if two names fit ("Sam" and "Samantha"), it asks.

## Build phases

1. **Songbook v1 and the library screen.** 50 checked tunes as JSON in the repo, the songbook index, the browsable list with counts, sort, shelves and filters, one search across My songs and the songbook, tap-to-play, auto-keep, + to keep. Forum search row. No server work.
2. **Account sync.** `songs` / `user_songs` tables and `api/songs.php`, upload of existing device songs, sync loop. (Already planned as iReal phase 4.)
3. **Share links.** `song_shares`, `/s/<code>` page (preview for visitors, open-and-keep for members), Share button with the system share sheet, copy link, QR, Open in iReal Pro.
4. **Voice.** "Add …", "Find …", "Share this (with …)" commands.
5. **People chips and Shared with me.** Needs accounts and, for students, instructor phase 1 (logins and studio links).
6. **Grow the songbook** to 150 to 250 tunes in batches; public-domain tunes with melody after Jan 1, 2027.
7. **Members' public charts** (optional): publishing with license, report and takedown, DMCA agent.

## Decisions for Will

1. **Don't mirror the forum; build our own songbook plus one-step import from the forum.** (Recommended.) Alternative: ask Technimo (iReal Pro's maker) for permission to host or link their forum library, which is unlikely to be granted and would tie us to them.
2. **Who checks songbook charts?** Will, a teacher he trusts, or both.
3. ~~Should visitors see the shared-link preview?~~ **Decided (Will, Dec 18): yes, visitors see a preview of a shared tune.**
4. **First 50 tunes:** which ones. On Will's to-do list (Dec 18); he's thinking it over. A starter list can come from the most-requested standards plus the progressions Will teaches most.
5. **Members' public charts:** build later, or never.

## Song key and page key (Dec 18)

Will: songs shouldn't fall into whatever key the page is set to; the two should work together. Built:
- Opening the Songs tab, loading a song, or reloading the page puts the page in the song's key and mode. When that changes the key, the song panel says so ("Switched to C minor, the key of Mr. P.C.").
- On the Songs tab, tapping a key letter moves the song to that key (same as the panel's Key menu) and saves it for that song. Reset key and tempo goes back to the original.
- Tapping Major, Minor or Blues against the song's own mode is allowed for study, with a bold, underlined notice ("You're viewing it in C major. Back to C minor").
- Leaving Songs for the Progression chart restores the progression's own key, as before.


## Starred songs (Dec 18)

Will asked for favorites. Each row in the Song library has a star; the "Starred" button filters to starred songs (with a count) and combines with the other filters. Stars are kept on the device with the per-song key and tempo (`iat-song-prefs-v1`), and Reset key and tempo keeps them. Voice: "star this song", "show my starred songs". Account sync later.
