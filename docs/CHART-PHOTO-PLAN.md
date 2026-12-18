# Import a chart from a photo: plan

Status: phases 1 and 2 built Dec 18, 2026 (Will picked option A, Claude Haiku). The reader stays off until `anthropic_api_key` is set in `app/config.local.php`. Phases 3 to 5 not started. Written Dec 18, 2026. Roadmap item 12 in `docs/SETUP.md`. Builds on `docs/SONG-LIBRARY-PLAN.md` (My songs, sync, sharing, members' public charts) and `docs/IREAL-PLAN.md` (the chart format and reader).

## Goal

Will (Dec 18): a member takes a picture of a chord chart (handwritten, printed, a lead sheet, a whiteboard) and it lands in their account as a playable chart. Each chart is marked as just for them or open to the community.

## What the member does

1. **Songs tab → Song library → Add from photo** (or say "import a chart from a photo"). On a phone this opens the camera; on a computer it opens a file picker, and dropping an image on the Songs tab works too.
2. **Take the picture.** The app straightens and crops it (auto-detects the page edges; the member can drag the corners). A second page can be added for two-page tunes.
3. **Check it (about 5 seconds later).** The review screen shows the photo and our chart side by side, bar for bar. Anything the reader wasn't sure of is outlined; tapping a bar opens the chord picker to fix it. Title, composer, key, style and tempo are filled in where the photo shows them and can be edited.
4. **Save.** The chart goes into My songs as **Private**, ready to play with the band and every visual tool. Two taps from the camera to playing in the common case: shutter, Save.

What we read: chord symbols, bar lines, repeats, first and second endings, section letters, time signature, title, composer, key. What we ignore on purpose: melody notes and lyrics. They're dropped, never stored, so a photo of a lead sheet becomes a changes-only chart like everything else on the site.

The photo itself is deleted from our server once the chart is read; only the chart is kept. (Option later: keep the photo privately with the chart for reference.)

## How the photo gets read: the options

The reader has to do more than find text. It has to understand a chart: which marks are chords, where bars start and end, repeats and endings, a slash chord versus a bar line, ø and Δ and superscripts, and messy handwriting. Whatever reads the picture, the result is written in the same chord text the songbook uses (`chord-map/songbook.js`), so `ireal.js` checks it and the band plays it.

| Option | How it works | Cost | Handwriting | Understands bars, repeats, endings | Work to build |
|--------|--------------|------|-------------|-----------------------------------|---------------|
| **A. Claude vision (Haiku 5.5)** | Our PHP endpoint sends the photo to the Claude API and gets the chart back as chord text plus a confidence per bar | About **$0.001 per photo** (a photo is roughly 2,500 image tokens plus about 1,500 tokens of instructions in, about 800 out, at $0.10 / $0.50 per million tokens: [Claude pricing](https://platform.claude.com/en/docs/about-claude/pricing)). 1,000 photos a month ≈ $1. | Good | Yes, it reads the chart as a chart | Small: one endpoint, one prompt, the review screen |
| **A+. Claude vision (Sonnet 5.5)** | Same, stronger model, used only when Haiku is unsure or the member taps "Try harder" | About **$0.016 per photo** ($2 / $10 per million tokens). | Very good | Yes | Same endpoint |
| **B. Google Cloud Vision OCR** | Returns words and their positions; our own code then has to work out bars, repeats and chord spelling from the layout | First 1,000 photos a month free, then $1.50 per 1,000 ([Vision pricing](https://cloud.google.com/vision/pricing)) | Fair on neat writing, weak on chord symbols (ø, Δ, superscripts) | No, we'd write all of that | Large: a layout parser for every chart style |
| **C. Free, on the device** | Tesseract in the browser now; Apple's Vision text reader and Google ML Kit inside the phone app later ([Capacitor OCR plugin](https://capgo.app/docs/plugins/ocr/)) | Free | Tesseract poor; Apple/ML Kit fair | No, same layout parser as B | Largest, and the good readers only arrive with the app |

Every option ends at the same review screen, so mistakes are cheap to fix whichever we pick.

**Recommendation: A (Claude Haiku 5.5), with A+ as a fallback button.** It's the only option that understands a chart rather than just reading words, it costs about a tenth of a cent per photo, and it's the least to build. Will prefers no paid API calls for now (voice plan, Dec 18), so this is his call; option C is the free path, at the cost of a weaker reader and much more work.

Guard rails if we pick A:

- The API key lives only in `app/config.local.php`; members never see it.
- Members only (logged in and approved). A per-member limit (say 30 photos a day) and a site-wide monthly spending cap set in the Anthropic console, so a bug or abuse can't run up a bill.
- A request carries only the image and our instructions: no member name or email.
- Images are shrunk on the device first (long side about 1,600 px), which keeps cost and upload time down.
- `claude -p` on Will's subscription can't be used for members (ruled out in `docs/VOICE-PLAN.md`); this needs an API key on a pay-as-you-go account.

## Private, shared and community charts

Every chart in the song store gets a **visibility**:

| Visibility | Who sees it | Default for |
|------------|-------------|-------------|
| **Private** | Only the member | Every import: photos, iReal links, files |
| **Shared** | People the member sends it to: a link, their students or teacher (see the song library plan's sharing) | When the member shares it |
| **Community** | Every member, in the Song library under a Community filter | Only after the member asks and we approve it |

**Making a chart Community** (a toggle on the chart, "Share with the community"):

1. The member confirms: "I wrote out these changes myself; there's no melody or lyrics; I'm happy for members to use them" and picks a license (CC BY, credit me, or CC0).
2. **Photos of printed books can't go Community.** If the photo shows a publisher's name, a copyright line or a book's page layout (The Real Book, a fake book, sheet music), the reader flags it and the chart stays Private or Shared. Charts written by hand or typed by the member are fine.
3. **Review before listing.** New community charts wait in an admin queue (like login approvals today) until Will, or a trusted teacher, plays them through and approves. Approved charts show the author's name and a Checked badge; the songbook stays on top in search.
4. **Report and takedown.** Every community chart has "Report this chart". Before Community goes live, register a DMCA designated agent with the US Copyright Office.
5. Duplicates: when a member submits a tune that's already in the songbook or community, they're shown the existing one first ("There's already a checked Autumn Leaves. Use it, or submit yours as a different version?").

Database (extends the song library plan's `songs` table): `visibility` (private / shared / community), `license`, `source` (photo / ireal / editor / songbook), `status` (draft / pending / approved / rejected), `reviewed_by`, `reviewed_at`, `reports`.

## Build phases

1. **Review screen and the chart editor.** Needed for any option: side-by-side photo and grid, tap a bar to fix, save to My songs. Useful on its own for typing charts in.
2. **Reader endpoint** `api/chart-photo.php` with the option Will picks, limits and caps, and a log of misreads (like the voice miss log) so we can improve the prompt.
3. **Account sync** (song library plan phase 2), so imported charts follow the member to other devices.
4. **Visibility and the community queue:** the toggle, the confirmation and license, the admin review page, report button, DMCA agent.
5. **Phone app extras:** share an image from Photos straight into In All Twelve, and the camera with live page-edge detection.

## What's built (Dec 18)

- **Where:** "Add from photo" in the Song library drawer, "From a photo of a chart…" under More ways, dropping or pasting an image on the Songs tab, and voice ("scan a chart", "take a picture of a chart").
- **On the device:** the photo is shrunk to 1600 px on its long side (JPEG, about 200-400 KB) and sent to `api/chart-photo.php`.
- **Server:** needs an approved login. Reads with `claude-haiku-5-5` using structured output (a JSON schema: title, composer, key, time, style, bpm, printed_source, not_a_chart, notes, sections of bars with an `unsure` flag). "Try harder" reads again with `claude-sonnet-5-5` (server-side refusal fallback on). No photo is stored. Each read logs one row in `chart_reads` (user, model, ok, reason, tokens, ms).
- **Limits:** `chart_photo_daily_limit` per member a day (default 30, admins unlimited) and `chart_photo_monthly_cap` for the whole site (default 3,000). Also set a monthly spend limit on the API key in the Claude Console.
- **Review screen:** the photo (click to zoom) beside the title, composer, key, time, tempo and style, then the bars as editable cells. Unsure bars are tinted, bars that don't read as chords are outlined red and block Save. Common spellings (Cmaj7, Am7, Bm7b5, Bdim7, N.C., %) are turned into chart text. Printed-book photos get a note that they can't go to the community.
- **Save:** builds iReal chart text, reads it with `ireal.js`, and saves it to My songs on the device with `source: 'photo'` and `visibility: 'private'`.

## Decisions for Will

1. **How photos are read:** decided Dec 18: A, Claude Haiku.
2. **Who approves community charts:** Will only, or Will plus trusted teachers.
3. **Keep the photo with a private chart?** Default no (privacy and storage).
