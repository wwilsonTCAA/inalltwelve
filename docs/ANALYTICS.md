# Usage analytics (Google Tag Manager + Google Analytics 4)

What we measure, how it is wired, and the one-time setup in Tag Manager and Analytics. Added Dec 18, 2026. Will chose Tag Manager (container `GTM-55NTR43Q`) so tags can be changed without a deploy.

## How it is wired

- `assets/analytics.js` loads on every page (homepage, fretboard map, account and admin pages), right after `theme.js`.
- It loads the Tag Manager container `GTM_ID` (`GTM-55NTR43Q`) at the top of that file; empty turns everything off. The ID is public by design.
- Events go to the dataLayer as `{event: 'song_play', ev: {song_title: …}}`. `ev` is cleared before each event, so no parameter carries over to the next. `site_area`, `instrument` and `theme` are pushed once per page as top-level dataLayer values.
- Nothing reaches Google Analytics until the container has a Google tag and a GA4 event tag (setup below). Consent mode defaults are set by the site before the container loads.
- The fretboard map adds its own events in one block near the end of `chord-map/app.html` ("usage analytics"). That block only watches; it never changes what the app does.
- Bump `?v=` on the `analytics.js` script tags (`index.html`, `chord-map/app.html`, `app/bootstrap.php`) when the file changes.

### Never sent

What people type or say (searches, voice words, chart text, photos), emails, names, and the titles of members' own songs and charts (they show as "(my song)" and "(custom chart)").

### Not tracked at all

- A browser that has opened any `/admin/` page. That keeps Will's own use out of the numbers. Undo it with `?analytics=on` on any address; `?analytics=off` opts any browser out.
- Browsers that send Global Privacy Control or Do Not Track, and local copies (`localhost`, files).
- Visitors in the EU, UK and Switzerland are measured without cookies (Google consent mode with storage denied); Google models those visits.
- Google signals and ad personalization are off.

## Events

Every event also carries `site_area` (home, fretboard_map, account, …), `instrument` (guitar, bass, piano on the map) and `theme` (light, dark).

| Event | When | Parameters |
|---|---|---|
| `page_view` | each page (automatic) | |
| `section_view` | the map opens, and each switch between Map, Custom charts, Songs | `section`, `from`, `how` = start on the first one |
| `song_open` | a song is opened in Songs (tap, library or voice) | `song_title`, `song_source` (songbook, starter, my_songs), `song_style`, `song_key` |
| `song_play` | Start is pressed on a song or a custom chart | the song fields, `play_from`, `bpm` |
| `ui_click` | every button, link, checkbox and menu, on every page | `control` (its label), `place` (the sheet, section or header it sits in), `action` (what it does, e.g. `view:song`, `song:bk-all-of-me`, `#followGo`), `value` for menus and checkboxes |
| `panel_open` | a sheet or dialog opens (Settings, Song library, Tell the app, help, chart photo) | `panel` |
| `voice_command` | a typed or spoken command runs | `how` (typed, spoken), `ok` (yes, no), `commands` (the command names it ran), `section` |
| `import_songs` | iReal Pro links are imported | `found`, `added`, `updated`, `errors`, `saved` |
| `chart_photo` | a chart photo is read or saved | `step` (read, read_failed, saved), `closer_look` |
| `undo`, `redo` | the chart's undo and redo | `section` |

### Friction events (possible GUI traps)

| Event | What it suggests | Parameters |
|---|---|---|
| `rage_click` | three or more taps within a second on one spot: something looked tappable and didn't respond, or responded too slowly | `control`, `place`, `interactive` (no = they were tapping something that isn't a control) |
| `quick_close` | a sheet or dialog was shut within 4 seconds with nothing done in it: opened by mistake, or not what they expected | `panel`, `seconds` |
| `u_turn` | left a section and came straight back within 5 seconds: the tab didn't lead where they expected | `section`, `visited`, `seconds` |
| `voice_undo` | Undo straight after a voice or typed command: it did the wrong thing | `commands`, `seconds` |
| `voice_command` with `ok` = no | a command wasn't understood (the words themselves go only to `/admin/voice.php`, as before) | |
| `js_error` | a script error someone actually hit | `message`, `where` |

## One-time setup (Will, then Claude)

**Will, in Google Analytics** (https://analytics.google.com):

1. **Admin** > **Create** > **Account** "In All Twelve" (data-sharing boxes unticked), property "In All Twelve", platform **Web**, URL `https://inalltwelve.com`. Leave Enhanced measurement on.
2. Copy the stream's **Measurement ID** (`G-…`, Admin > Data streams > the stream).
3. Admin > Data collection and modification > **Data retention**: event data **14 months**.

**In Tag Manager** (https://tagmanager.google.com, container `GTM-55NTR43Q`; Claude can do this in the Claude app's browser once Will is signed in):

4. **Variables** > New > Data Layer Variable, version 2, one per parameter: `ev.section`, `ev.from`, `ev.how`, `ev.visited`, `ev.song_title`, `ev.song_source`, `ev.song_style`, `ev.song_key`, `ev.play_from`, `ev.bpm`, `ev.control`, `ev.place`, `ev.action`, `ev.value`, `ev.panel`, `ev.interactive`, `ev.ok`, `ev.commands`, `ev.step`, `ev.seconds`, `ev.message`, `ev.where`, and top-level `site_area`, `instrument`, `theme`. Name each `dlv - <parameter>`.
5. **Triggers** > New > Custom Event, event name (regex) `^(section_view|song_open|song_play|ui_click|panel_open|voice_command|voice_undo|import_songs|chart_photo|undo|redo|rage_click|quick_close|u_turn|js_error)$`, named "IA12 events".
6. **Tags** > New > **Google tag** with the `G-…` ID, trigger Initialization - All Pages. Shared event settings: `site_area`, `instrument`, `theme` from their variables.
7. **Tags** > New > **Google Analytics: GA4 Event**, Measurement ID the same `G-…`, event name `{{Event}}`, event parameters: each `ev.` variable from step 4 under its plain name (`song_title` = `{{dlv - song_title}}`, …). Trigger "IA12 events".
8. **Preview** on https://inalltwelve.com to check the events, then **Submit** > Publish.

**Back in Google Analytics:**

9. Admin > Data display > **Custom definitions** > custom dimension, scope **Event**, one for each parameter name in step 4 except `bpm` and `seconds`, which are custom **metrics**. GA only reports a parameter after it is registered, and not backwards, so do this on day one.
10. Optional: mark `song_play` as a **key event**.

## Answering the questions

In GA, **Explore** > Free form. Pick the event in a filter (`Event name` exactly …), then the dimension as rows and `Event count` (or `Total users`) as values.

- **Most popular sections**: `section_view` by `section`, split by `instrument`.
- **Most popular songs**: `song_open` and `song_play` by `song_title`; filter `song_source` = songbook for our own tunes.
- **How often features are used**: `ui_click` by `action` and `control`, split by `place`. Voice: `voice_command` by `how` and `ok`.
- **GUI traps**: `rage_click` by `control` and `place`; `quick_close` by `panel`; `u_turn` by `section` and `visited`; `voice_undo` by `commands`; `js_error` by `message`. A control that tops the rage list, or a sheet that is mostly closed straight away, is the place to look.
- **Watch it live**: Reports > Realtime, or Tag Manager's Preview mode, which shows every dataLayer event as it happens.

## Still to decide

- A short privacy page (what we measure, the opt-out link). Google's terms ask sites that use Analytics to say so.
- Whether to show a cookie banner. It isn't needed with the EU/UK/CH setup above; revisit if the app goes on sale there in earnest.
