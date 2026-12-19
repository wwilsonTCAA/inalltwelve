# Usage analytics (Google Analytics 4)

What we measure, how it is wired, and the one-time setup in Analytics. Added Dec 18, 2026.

`GTM-55NTR43Q` looks like a Tag Manager container but is the **Google tag** that Google Analytics made for property `G-GCTM14YGJW`. It is managed in Google Analytics (Admin > Data collection and modification > Data streams > the stream > Configure tag settings), not at tagmanager.google.com, where it doesn't appear. It sends page views and enhanced measurement (scrolls, outbound clicks, site search) by itself.

## How it is wired

- `assets/analytics.js` loads on every page (homepage, fretboard map, account and admin pages), right after `theme.js`.
- It loads that Google tag (`GTM_ID` at the top of the file; empty turns everything off; the ID is public by design) and sends our events with `gtag('event', name, params)`, which the tag forwards to the property. Checked live on Dec 18: page_view and a test event reached `g/collect` for `G-GCTM14YGJW`.
- `site_area`, `instrument` and `theme` are set once per page with `gtag('set')` and ride on every event. Consent mode defaults are set before the tag loads.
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
| `section_view` | the map opens, and each switch between Map, Custom charts, Songs, Practice | `section`, `from`, `how` = start on the first one |
| `song_open` | a song is opened in Songs (tap, library or voice) | `song_title`, `song_source` (songbook, starter, my_songs), `song_style`, `song_key` |
| `song_play` | Start is pressed on a song or a custom chart | the song fields, `play_from`, `bpm` |
| `ui_click` | every button, link, checkbox and menu, on every page | `control` (its label), `place` (the sheet, section or header it sits in), `action` (what it does, e.g. `view:song`, `song:bk-all-of-me`, `#followGo`), `value` for menus and checkboxes |
| `panel_open` | a sheet or dialog opens (Settings, Song library, Tell the app, help, chart photo) | `panel` |
| `voice_command` | a typed or spoken command runs | `how` (typed, spoken), `ok` (yes, no), `commands` (the command names it ran), `section` |
| `import_songs` | iReal Pro links are imported | `found`, `added`, `updated`, `errors`, `saved` |
| `chart_photo` | a chart photo is read or saved | `step` (read, read_failed, saved), `closer_look` |
| `undo`, `redo` | the chart's undo and redo | `section` |
| `app_install` | the install offer (`assets/install.js`) | `step` (offered, accepted, dismissed, installed, banner_closed), `where` (settings, banner) |
| `lick_open` | a lick or arpeggio is opened in Songs | `lick` (its id in `chord-map/licks.js`) |
| `lick_play` | Play is pressed on a phrase, or Play the set | `lick` (id, or `set`) |
| `phrase_saved` | someone saves a phrase they wrote | none |
| `phrase_take` | a played or sung take is written down | `notes` (how many) |
| `drill_done` | a Practice drill round finishes | `drill` (note, interval, majmin, targets, shapes), `score` (0 to 10) |
| `app_launch` | once a session, when the site runs as the installed app | |

### Friction events (possible GUI traps)

| Event | What it suggests | Parameters |
|---|---|---|
| `rage_click` | three or more taps within a second on one spot: something looked tappable and didn't respond, or responded too slowly | `control`, `place`, `interactive` (no = they were tapping something that isn't a control) |
| `quick_close` | a sheet or dialog was shut within 4 seconds with nothing done in it: opened by mistake, or not what they expected | `panel`, `seconds` |
| `u_turn` | left a section and came straight back within 5 seconds: the tab didn't lead where they expected | `section`, `visited`, `seconds` |
| `voice_undo` | Undo straight after a voice or typed command: it did the wrong thing | `commands`, `seconds` |
| `voice_command` with `ok` = no | a command wasn't understood (the words themselves go only to `/admin/voice.php`, as before) | |
| `js_error` | a script error someone actually hit | `message`, `where` |

## One-time setup in Google Analytics (Will)

1. Admin > Data display > **Custom definitions** > Create custom dimension, scope **Event**, dimension name = event parameter = each of: `section`, `from`, `how`, `visited`, `song_title`, `song_source`, `song_style`, `song_key`, `play_from`, `control`, `place`, `action`, `value`, `panel`, `interactive`, `ok`, `commands`, `step`, `site_area`, `instrument`, `theme`. GA only reports a parameter after it is registered, and not backwards, so do this on day one.
2. Custom metrics tab: `seconds` and `bpm` (scope Event, unit Standard).
3. Admin > Data collection and modification > **Data retention**: event data **14 months**.
4. Admin > Data collection and modification > **Data collection**: turn **off user-provided data collection** (it is on, with automatic detection of emails, phone numbers and addresses on pages, which we don't want).
5. Optional: Admin > Data display > Events, mark `song_play` as a **key event**.

## Answering the questions

In GA, **Explore** > Free form. Pick the event in a filter (`Event name` exactly …), then the dimension as rows and `Event count` (or `Total users`) as values.

- **Most popular sections**: `section_view` by `section`, split by `instrument`.
- **Most popular songs**: `song_open` and `song_play` by `song_title`; filter `song_source` = songbook for our own tunes.
- **How often features are used**: `ui_click` by `action` and `control`, split by `place`. Voice: `voice_command` by `how` and `ok`.
- **GUI traps**: `rage_click` by `control` and `place`; `quick_close` by `panel`; `u_turn` by `section` and `visited`; `voice_undo` by `commands`; `js_error` by `message`. A control that tops the rage list, or a sheet that is mostly closed straight away, is the place to look.
- **Watch it live**: Reports > Realtime, or Admin > DebugView with the Google Analytics Debugger browser extension.

## Still to decide

- A short privacy page (what we measure, the opt-out link). Google's terms ask sites that use Analytics to say so.
- Whether to show a cookie banner. It isn't needed with the EU/UK/CH setup above; revisit if the app goes on sale there in earnest.
