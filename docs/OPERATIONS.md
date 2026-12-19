# Business register

What In All Twelve owns, pays for, has released and has promised, kept the way a business keeps its books. Started Dec 19, 2026 at Will's ask. Each section is written so it can become its own department document later (billing first, once Stripe is on).

No passwords, keys or card numbers here. Those stay in `app/config.local.php` on the server, GitHub secrets, and each service's own account. "Owner" is whose login controls the account.

**Keep it current:** when a domain, service, release, price or legal promise changes, update its row here in the same PR. "Unknown" means nobody has recorded it yet. Fill it in when you can.

## 1. Domains

| Domain | Bought | Registrar | Expires | Renewal | Points to | Status |
|---|---|---|---|---|---|---|
| inalltwelve.com | Dec 2026 | Bluehost | Dec 17, 2028 | Auto | Bluehost `public_html` (primary) | Live, free SSL |
| inall12.com | Dec 2026 | Bluehost | Dec 17, 2028 | Auto | Alias of `public_html`; `.htaccess` redirects to inalltwelve.com | Live |
| 12tracks.com | Dec 19, 2026 | Unknown | Unknown | Unknown | Nothing yet | Planned home of the 12 Tracks recorder (roadmap item 16) |
| 34tracks.com | Dec 19, 2026 | Unknown | Unknown | Unknown | Nothing yet | Bought as a pun ("three 4-tracks"); use not decided. Likely a redirect to 12tracks.com |
| qyb.sib.mybluehost.me | Bluehost's temporary address | Bluehost | With hosting | | Same site, not redirected | Also the FTP host for deploys |

Still to decide: whether 12tracks.com serves the recorder alone or redirects to `/recorder/`, and a trademark search for "12 Tracks" in music software before launch under that name (`RECORDER-PLAN.md`). How to add a domain to the site: `SETUP.md`, "Bluehost notes".

## 2. Accounts and services

Every outside service we depend on.

| Service | What for | Owner | Plan and cost | Secret lives in | Status |
|---|---|---|---|---|---|
| Bluehost | Hosting, domains, MySQL, email forwarder, edge cache | Will | Starter shared hosting; cost and renewal date unknown | Bluehost login; DB password in `config.local.php` | Live since Dec 17 |
| GitHub | Code (`wwilsonTCAA/inalltwelve`, private), deploys through Actions | Will | Unknown (free tier assumed) | FTP login in Actions secrets | Live |
| Google Analytics 4 | Usage numbers (`G-GCTM14YGJW`) | Will's Google account | Free | None (ID is public) | Live, set up Dec 18 (`ANALYTICS.md`) |
| Google Cloud, project `in-all-twelve` | YouTube Data API key for the play-along recording list | Will's Google account | Free quota, 100 searches a day | `youtube_api_key` | Live Dec 18 |
| Anthropic (Claude API) | Reading chart photos (Claude Haiku, about $0.001 a photo) | Will | Pay as you go; capped at 30 photos per member a day and 3,000 a month site-wide | `anthropic_api_key` | Live Dec 18; spend at `/admin/chart-reads.php` |
| Stripe | Student memberships | Will (to create) | A fee per charge, no monthly fee (check stripe.com/pricing when setting up) | Stripe keys in `config.local.php` | Not set up (roadmap item 1) |
| Apple Developer Program | App Store apps (In All Twelve, 12 Tracks) | Not created | Yearly fee ($99 a year when last checked; confirm at signup) | | Needed for store apps (roadmap item 5) |
| Google Play Console | Play Store apps | Not created | One-time fee ($25 when last checked; confirm at signup) | | Needed for store apps |

## 3. Releases and app versions

| Product | Where | Current version | How it updates | Status |
|---|---|---|---|---|
| Website and Fretboard map | inalltwelve.com | Whatever is on `main` | Every merge to `main` deploys by FTPS within minutes. Browser caches are refreshed by the `?v=` numbers on script and stylesheet tags | Live, open beta, free |
| Installable web app ("In All 12") | Add to Home Screen / Install from the site | Service worker `ia12-v1` (`sw.js`) | Pages always load fresh; bump `VERSION` in `sw.js` when the offline page changes | Live Dec 18 |
| Recorder (to become 12 Tracks) | `/recorder/` | Phase 1 | With the website | Live Dec 19 |
| iPhone and iPad app (App Store) | | None | | Planned (Capacitor wrapper) |
| Android app (Google Play) | | None | | Planned |
| 12 Tracks store app | | None | | Idea (Will, Dec 19): its own free app with local storage, leading into In All Twelve |

Release history is the merged PR list on GitHub. Major milestones:

- Dec 17, 2026: hosting bought, first deploy, inalltwelve.com live.
- Dec 18: style guide, Fretboard map rename, teacher and student logins, voice control, iReal import and band, songbook, bass and piano maps, chart photos, analytics, play-along, installable app, tuner, metronome, drills.
- Dec 19: account menu, persistent state everywhere, Lessons for every student, Phrases, recording takes (admins), four-track recorder.

## 4. Analytics

- Google Analytics 4, property `G-GCTM14YGJW`, through its Google tag `GTM-55NTR43Q` (managed in GA). Data kept 14 months.
- Saved report: Explore "In All Twelve usage" with Sections, Songs, Features and GUI traps tabs.
- What's tracked and never tracked, and the privacy rules: `ANALYTICS.md`.
- Our own database (not GA) keeps students' practice history for their teachers, missed voice commands, chart-photo usage and site email logs. All are on `/admin/`.
- Not decided yet: which few numbers we watch each month (for example visitors, sign-ups, approved teachers, weekly active players, and paying students once Stripe is on).

## 5. Billing and money (becomes its own department with Stripe)

- **Prices** (Will, Dec 18; beta, may change, never shown on the site): students $5 a month or $40 a year; founding offer $30 a year; 30-day trial for students with a teacher. Teachers and admins free. Reasoning: the competitor and pricing report (Claude Doc, Dec 18).
- **Running costs:** fill in the Bluehost and domain amounts above. Anthropic is the only cost that grows with use, and it's capped.
- **Still to set up:** Stripe account and products (roadmap item 1), where receipts and payouts go, sales tax, and a monthly money check (revenue, Stripe fees, running costs).

## 6. Legal and policies

| Item | Where | Status |
|---|---|---|
| Privacy page | `/privacy.php` | Live Dec 18. Update it whenever data handling changes |
| Terms of service | None | Needed before taking payments |
| Children (COPPA) | Students 13 and up; recordings never from under-13s | Written in `RECORDING-PLAN.md` and `INSTRUCTOR-PLAN.md`; not enforced at sign-up yet |
| Lawyer review | Recording, iReal format, community charts | Suggested before recording or community charts open to paying students |
| DMCA designated agent | US Copyright Office | Needed before community charts go live (`CHART-PHOTO-PLAN.md`) |
| Sound licenses | Big Rusty Drums (CC0); FluidR3 GM guitar, bass and piano (CC BY 3.0, needs credit) | In use. Superior Drummer and Kontakt sounds can't be shipped |
| YouTube terms | Play-along stays free (YouTube forbids charging to watch embeds) | Built that way |
| "12 Tracks" trademark search | | To do before launching under the name |

## 7. Support and email

- support@inalltwelve.com: cPanel forwarder to Will's Gmail (Dec 18). Used by the contact form (`/contact.php`) and the privacy page.
- Site mail goes from no-reply@inalltwelve.com (`mail_from`) with PHP `mail()`. Log and test buttons: `/admin/mail.php`. Delivery not yet confirmed (Will's to-do).

## 8. Brand

- Product: **In All Twelve** (short name "In All 12"). Main tool: **Fretboard map** (never "CAGED" in anything people see). **Phrases** (not licks). Recorder: planned name **12 Tracks**.
- Look: `STYLE-GUIDE.md`. The "12" tile is the mark for now; a full logo is still open.
