# In All Twelve

Music theory site for guitar, bass and piano at https://inalltwelve.com. Read `docs/SETUP.md` first: it records hosting, domains, deploys, database and the site map. Every doc is listed in `docs/README.md`; what's built, what's next and Will's to-do are in `docs/ROADMAP.md`.

- Docs: when a feature ships or a decision is made, update its plan's status line and its row in `docs/ROADMAP.md` in the same PR. "Roadmap item N" means `docs/ROADMAP.md`; "competitor feature N" means `docs/FEATURE-ROADMAP.md`. A new plan gets a line in `docs/README.md`. Domains, outside services, costs, app versions, analytics setup and legal promises go in `docs/OPERATIONS.md` (the business register); update it in the same PR when any of them change.

- Plain static HTML + PHP 8 + MySQL on Bluehost shared hosting (Apache). No build step, no Composer; Stripe is called with curl in `app/bootstrap.php`.
- Pushing to `main` deploys to Bluehost over FTPS (`.github/workflows/deploy.yml`). Treat a push as a production release.
- Never commit secrets. They live only in `app/config.local.php` on the server and in GitHub Actions secrets.
- The chord map is one large file, `chord-map/app.html` (originally a Claude artifact). Edit it surgically. The iReal Pro reader is `chord-map/ireal.js` and the backing band is `chord-map/band.js`; both load before the main script, and their `<script>` tags carry `?v=`: bump it when either changes.
- Lint PHP with `php -l` before pushing. A local test needs MariaDB and `php -S`; create `app/config.local.php` from the example for that and don't commit it.
- Keep `docs/SETUP.md` up to date when hosting, domains or settings change.
- Colors, fonts and the look of the site and app: `docs/STYLE-GUIDE.md`. Tokens live in `assets/tokens.css`, loaded by every page; change them there. The site sits behind an edge cache, so when a stylesheet changes, bump the `?v=` on its links in `index.html`, `chord-map/app.html` and `app/bootstrap.php`.
- Usage analytics (GA4 G-GCTM14YGJW via its Google tag GTM-55NTR43Q, managed in GA): `assets/analytics.js` on every page, plus one watch-only block at the end of the main script in `chord-map/app.html`. Never send what people type or say. Events and setup: `docs/ANALYTICS.md`. Bump `?v=` on its script tags when it changes.
- SITE RULE, persistent state: every view, filter, tab, drawer, tool and editor remembers its last state across visits, with a clear reset or erase button where useful. Build every new feature this way. Details: "Persistent state" in `docs/STYLE-GUIDE.md`.
- SITE RULE, voice first: In All Twelve and 12 Tracks are voice-first. Every feature can be run by voice as well as by click, tap and swipe; new features ship with their voice commands. Details: "Voice first" in `docs/STYLE-GUIDE.md`.
