# In All Twelve style guide

The look of In All Twelve on the website and in the future mobile app. Agreed with Will on Dec 17, 2026. The design canvas with the mockups is at https://claude.ai/artifact/4pfwxn9ipnjZmzGGbZG4MD (page "Round 2").

The code source of truth is `assets/tokens.css`. The homepage, the account pages and the chord map all load it. Change a color or font there, not in each page.

## Feel

Clean, calm and easy on the eyes, and obvious what to do next.

- Quiet graphite surfaces let the diagrams carry the color. The warm touch is the rosewood fretboard. No stock photos of guitars.
- Every screen has one main action, shown as the one filled accent button. Everything else is a quiet outline button or a link.
- Plain, friendly words. Headlines are in sentence case, never in all capitals. Small labels are sentence case too.

## Two themes

| Theme | When | Feel |
|---|---|---|
| **Lead sheet** (light) | The default for everyone | Soft light gray page, white cards, near-black text, brand-blue buttons |
| **Night session** (dark) | When the visitor picks it | Graphite page and cards, white text, white buttons with brand-blue text. Easy on the eyes |

Light is the default and the device's dark-mode setting is ignored (Will, Dec 18). A Dark mode / Light mode switch sits in the header of every site page; in the fretboard map it lives only in Settings > Theme (Will took it out of the crowded app bar, Dec 18; voice "dark mode" still works). `assets/theme.js` saves the choice in a first-party cookie, `iat_theme`, for a year, and sets `<html data-theme>`; PHP pages also read the cookie so they render in the right theme from the first paint.

## Colors

Since Dec 18, 2026 the palette follows the reference design file Will supplied: graphite neutrals, one brand blue, teal and amber as accents. The other organization's own brand colors (its red) are not used.

| Token | Role | Lead sheet (light) | Night session (dark) |
|---|---|---|---|
| `--bg` | Page background | `#F5F5F7` | `#1D1D1F` |
| `--surface` | Cards, panels | `#FFFFFF` | `#26262A` |
| `--surface-2` | Raised or pressed areas | `#E8E8EA` | `#2F2F34` |
| `--ink` | Main text | `#1D1D1F` | `#FFFFFF` |
| `--ink-soft` | Body copy, secondary text | `#4A4A52` | `#C4C4CC` |
| `--muted` | Captions, labels | `#5E636A` | `#9A9AA6` |
| `--line` | Borders, dividers | `#D9D9DD` | `#3A3A3F` |
| `--brand` | Brand blue | `#2E3092` | `#2E3092` |
| `--accent` | Main button, logo tile, highlights | `#2E3092` brand blue | `#FFFFFF` white |
| `--on-accent` | Text on the accent | `#FFFFFF` | `#2E3092` |
| `--link` | Inline links | `#3F4FD6` | `#A3A8F5` |
| `--root` | Root notes on diagrams only | `#A9501F` | `#D1A545` amber |
| `--on-root` | Text on a root dot | `#FFFFFF` | `#1D1D1F` |
| `--second` | Chord tones, success | `#3E7A63` teal | `#7FAF9A` teal |
| `--err` | Errors | `#B1335A` | `#EC7D9C` |
| `--neck` | The fretboard | `#3A2921` | `#2B1E18` |

Rules:

- Use the accent for one thing per area, usually the main action. Light theme: brand blue with white text. Dark theme: white with brand-blue text. No amber in the interface (Will, Dec 18): amber appears only on root notes.
- Root notes always use `--root`, so they stand out on the neck. Other chord tones use `--second`. This is the same on the site and in the app.
- The fretboard stays rosewood brown in both themes. It is In All Twelve's own touch.
- The five CAGED shapes keep their own colors (`--shC`, `--shA`, `--shG`, `--shE`, `--shD`), because players learn to read them.
- Text must meet 4.5:1 contrast on its background. All pairs above do. The reference file's `#6F747B` gray fails on the light background, so labels use `#5E636A` there.

## Type

- **Manrope** for everything: headings, body, buttons, the logo and the 12 tile. Loaded from Google Fonts at weights 400 to 800. Headings use 700 (800 for the tile).
- **JetBrains Mono** only for small numbers that must line up: fret numbers, key labels.
- **Oswald** only inside the chord map's real-book style chart.

| Use | Size | Weight | Letter spacing |
|---|---|---|---|
| Page headline (h1) | 36 to 72px, fluid | 700 | -0.035em |
| Section headline (h2) | 26 to 38px | 700 | -0.025em |
| Card title (h3) | 19px | 700 | -0.01em |
| Body | 16 to 19px, line height 1.55 | 400 | normal |
| Label, eyebrow | 12.5 to 14px | 700 | 0.01 to 0.02em, sentence case |
| Button | 15 to 16px | 700 | normal |

No all-caps anywhere, including eyebrows and badges, even where the reference file uses uppercase.

## The 12 tile (tab icon)

- A rounded square with "12" in Manrope ExtraBold, as large as fits: the digits fill about 70% of the tile's width and 57% of its height, centered both ways. The 12 is drawn as a shape (not text) so every browser shows Manrope. To change it, regenerate the path from Manrope ExtraBold at size 25, letter-spacing -1.6.
- Files: `favicon.svg` (brand-blue tile with a white 12, which flips to a white tile with a brand-blue 12 when the browser is in dark mode), `favicon-32.png`, `favicon.ico`, `apple-touch-icon.png`. Every page links them.
- In the header, the tile uses `--accent` and `--on-accent`.

## Shapes and spacing

- Buttons: 10px corners, at least 44px tall (48px for the main call to action), 22px side padding.
- Cards and panels: 14px corners, 1px `--line` border, `--surface` fill. No drop shadows.
- Spacing steps: 4, 8, 12, 16, 20, 24, 32, 40, 56px.
- Touch targets are at least 44px on every screen, web and app.

## Diagrams

Diagrams are the heart of the product, so they look the same everywhere.

- Chord boxes are vertical: strings as columns, a thick nut line at the top, × for muted and an open circle for open strings.
- The neck is horizontal, low strings at the bottom, in `--neck` with `--fret` lines.
- Dots are filled circles with the interval inside (R, 3, 5, 7…) in bold. Root = `--root`, chord tones = `--second`.
- Color notes (9, 11, 13 over a chord) are rings in `--color-note` (sky), the same in both themes because the neck stays dark. Filled means "land here", a ring means "color".
- Roots on the neck ring in `--neck-root` (amber). A root the grip leaves out gets a dashed amber ring, so it still reads as a target while soloing (Will, Dec 19). Will turned down a full note-color key under the neck as too busy.

## Photography

Lifestyle photos of real people playing in warm, real rooms, the kind of feel Berklee uses. Not stock product shots of guitars. Until there are real photos, leave the space out rather than use stock.

## App-first screens

Tool pages (the chord map first) are laid out as app screens, so the same layout can ship inside the mobile app later.

- **App bar** at the top, about 60px: back link, screen title, the screen's main picker (on the chord map, scale and key), then Settings and Help. It stays pinned on tablets and computers and scrolls away on phones.
- **One stage card** holds the thing being studied and the controls that change it, joined in one panel: on the chord map, the chord strip, the neck and the box buttons. No loose labels or floating captions outside a card. All of the card's controls sit in one row at its top (chord type, shape, neck view, size), never split between top and bottom; a short caption for the diagram sits under it. What the stage drives (the chord cards, progression or songs under it) goes in a second card of its own, with the smaller cards inside it on `--bg`.
- **Diagrams size themselves** to the screen: as wide as the card allows, never taller than the window. The player can make them bigger or smaller (+, -, Fit, or by dragging the handle) and the choice is remembered.
- **Settings and help open over the page** (a panel on computers, a bottom sheet on phones, a dialog for help) instead of taking room on it. Long explanations live in Help.
- **Rows of choices fill their row.** A strip of chords spreads across the full width; on a phone it scrolls sideways rather than wrapping.
- Content width up to 1600px, 12px page margins on phones and 24px from 900px up.

## Persistent state (site rule)

Will's rule (Dec 19, 2026): **everything a person sets up stays set up.** Every view, tab, filter, sort, search, picker, open drawer or step, tool and editor comes back on the next visit exactly as it was left. Nobody should have to set the same thing twice.

- Keep it on the device (`localStorage`), and in the account once account sync exists. On the fretboard map most of it lives in `state` and is written by `save()` (the key list is in two places: the load list and `save()` itself). Lessons keeps `ia12-book-v1`; Tools keeps `iat-tools-v1`; the teacher's lesson editor keeps unsaved edits per page.
- Restore safely: check a kept value still makes sense (the song, page or chord still exists) and fall back to the default if not.
- Don't reopen things that start the mic or cover the page (Tools, Ask, the song library sheet, Play along) on load; do remember what was inside them.
- Always give a way back. Settings has **Reset settings to default** (forgets settings and panels, never what the person made: charts, songs, stars, lessons, scores). Where unsaved work is kept, give a clear button to drop it: Custom charts shows **Erase chart** for a chart never saved and **Back to saved** for a saved one with changes (Undo brings it back); the lesson editor shows **Discard changes**. The Songs library has Clear filters; a song has Reset key and tempo.
- New features follow this rule from the start, and the Reset button's key list in `chord-map/app.html` gets any new settings key.

## Voice first (site rule)

Will's rule (Dec 19, 2026): **In All Twelve and 12 Tracks are voice-first apps.** Everything a player does can be done by talking to the app, as well as by clicking on a computer and tapping and swiping on a phone or tablet. Neither way is second-class.

- Every new feature ships with its voice commands, added to the command rules and to "What can I say?" (`docs/VOICE-PLAN.md`), and every tap goes through the same action path a command uses, so the two can't drift apart.
- Spoken commands show a caption of what was heard and what happened, with Undo. Anything that loses work asks first and waits for "yes".
- Swipes do the obvious things on phones and tablets (next and previous chord, page, take; swipe a track to delete it with Undo), with a button for each for people who don't swipe.
- The app can answer out loud where it helps (ear training, recording), with captions always on screen.

## The mobile app

The app uses these same tokens, fonts and diagram rules. On the phone:

- Bottom tab bar: Map, Keys, Practice, Account.
- Key and shape pickers are rows of 44px chips; the selected one is filled with the accent.
- One full-width accent button per screen for the main action (for example, Play chord).

## Still open

- A theme switch on the rest of the site (the chord map has one in Settings, saved on the device as `iat-theme`).
- Retuning the five CAGED shape colors to the warm palette.
- A full logo. For now the mark is the "12" tile.
- Real lifestyle photos.

## Changes

- Dec 18, 2026: Night session background changed from rosewood brown to midnight blue, because the brown didn't read well on the chord map (Will). The fretboard stays rosewood.
- Dec 18, 2026: the amber accent became white (dark theme) and midnight (light theme). Amber stays only for root notes, as `--root`. The 12 tab icon is now on every page.
- Dec 18, 2026: palette, fonts and corner sizes now follow Will's reference design file: graphite neutrals, brand blue `#2E3092`, teal and amber accents, Inter Tight and Inter instead of Manrope.
- Dec 18, 2026: light is the default, the device setting is ignored, and a dark/light switch saved in a cookie is on every page. Membership and pricing are hidden during the open beta.
- Dec 18, 2026: back to Manrope for all text (Will liked the new colors and shapes but preferred Manrope over Inter Tight and Inter).
- Dec 19, 2026: bigger 12 on the tab icon, drawn as a shape so it is Manrope everywhere (Will picked blue tile, bigger 12 over black, which disappears on dark tab bars).
- Dec 19, 2026: Persistent state became a site rule (Will): every configurable view remembers its last state, with reset buttons where useful.
- Dec 19, 2026: in the light theme, chord cards and the song chart sit on the Lessons page's paper (#FFFCF6, border #E2D5C2, ink #2A1E17), like a lead sheet. The dark theme keeps its graphite cards (Will).
