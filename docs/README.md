# Docs index

Every document about In All Twelve, what it's for, and where things stand. Updated Dec 19, 2026. Add a line here when you add a doc.

## Start here

| Doc | What it's for |
|---|---|
| [`../CLAUDE.md`](../CLAUDE.md) | Short working rules for Claude: deploys, secrets, versions to bump, site rules |
| [`SETUP.md`](SETUP.md) | How the site runs: hosting, domains, deploys, settings file, site map, logins, Bluehost notes |
| [`ROADMAP.md`](ROADMAP.md) | **What's built, what's next, and Will's to-do.** Roadmap items 1 to 18 with status |
| [`OPERATIONS.md`](OPERATIONS.md) | **The business register:** domains, services and costs, app versions and releases, analytics, billing, legal, support, brand |
| [`STYLE-GUIDE.md`](STYLE-GUIDE.md) | Colors, fonts, themes, app-first screens, and the persistent-state and voice-first site rules |

## Feature plans

Each plan records Will's ask, what was decided, what's built, what's next, and open questions for Will.

| Doc | Feature | Roadmap item | Status (Dec 19) |
|---|---|---|---|
| [`FEATURE-ROADMAP.md`](FEATURE-ROADMAP.md) | Competitor features 1 to 13 and the placement rules for every new feature | 14 | 1 to 6 and 8 live, rest mostly planned |
| [`INSTRUCTOR-PLAN.md`](INSTRUCTOR-PLAN.md) | Teacher and student logins, practice history, Lessons | 6 | First version live |
| [`IREAL-PLAN.md`](IREAL-PLAN.md) | iReal Pro import and the backing band | 7 | Live |
| [`BASS-PIANO-PLAN.md`](BASS-PIANO-PLAN.md) | Bass and piano maps, homepage instrument picker | 8, 9 | Live |
| [`VOICE-PLAN.md`](VOICE-PLAN.md) | Typed and spoken commands, "Hey 12" | 10 | Phases 1 and 2 live |
| [`SONG-LIBRARY-PLAN.md`](SONG-LIBRARY-PLAN.md) | Songbook, Song library drawer, sharing | 11 | Songbook and drawer live |
| [`CHART-PHOTO-PLAN.md`](CHART-PHOTO-PLAN.md) | Chart from a photo; private, shared and community charts | 12 | Photo import live |
| [`PLAY-ALONG-PLAN.md`](PLAY-ALONG-PLAN.md) | Play along with YouTube recordings | 13 | Phase 1 live |
| [`RECORDING-PLAN.md`](RECORDING-PLAN.md) | Record yourself over the band, share takes with a teacher | 15 | Built, admins only |
| [`RECORDER-PLAN.md`](RECORDER-PLAN.md) | Four-track recorder at `/recorder/`, planned as "12 Tracks" | 16 | Phase 1 built |
| [`LICKS-PLAN.md`](LICKS-PLAN.md) | Phrases (licks and arpeggios); the app says Phrases | 17 | Live |
| [`LEARNING-SUITE-PLAN.md`](LEARNING-SUITE-PLAN.md) | Ear training by voice, theory guide, Ask a question, notation and scores, timing grades, 12 Tracks tie-in | 18 | Planned; Will's answers in |

## Running the site

| Doc | What it's for |
|---|---|
| [`ANALYTICS.md`](ANALYTICS.md) | Google Analytics 4: what's tracked, privacy rules, setup |
| [`../README.md`](../README.md) | Short repository overview and one-time setup steps |

## Working notes

`superpowers/specs/` and `superpowers/plans/` hold design notes and step-by-step build plans written while building a feature (so far: the Practice tab, Dec 18). They're a record of how it was built, not kept up to date; the feature's status lives in `ROADMAP.md`.

## Conventions

- **Numbers.** "Roadmap item N" means `ROADMAP.md`. "Competitor feature N" (or "`FEATURE-ROADMAP.md` item N") means that file. Don't write a bare "item N".
- **Status lines.** Each plan opens with a one-line status and date. When something ships, update that line and its row in `ROADMAP.md` in the same PR.
- **Names.** The tool is the **Fretboard map** (the address stays `/chord-map/`; don't call it CAGED in anything people see). Licks are **Phrases**. The recorder is planned to become **12 Tracks**, not renamed yet.
- **No secrets** in any doc. Passwords and keys live only in `app/config.local.php` on the server and in GitHub secrets.
