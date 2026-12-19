# In All Twelve: how everything is set up

The record of what runs where, as set up on Dec 17, 2026. No passwords or keys belong in this file. They live only in Bluehost, GitHub secrets, and `app/config.local.php` on the server.

## At a glance

| Piece | Where | Notes |
|---|---|---|
| Code | GitHub, `wwilsonTCAA/inalltwelve` (private), branch `main` | Every push to `main` deploys |
| Hosting | Bluehost **Starter** shared hosting, account 53218498, data center Ashburn | cPanel home `/home1/qybsibmy`, site files in `public_html` |
| Main address | https://inalltwelve.com | Served through Bluehost's security layer |
| Second domain | inall12.com | cPanel alias of `public_html`; `.htaccess` sends it to https://inalltwelve.com |
| Temporary address | https://qyb.sib.mybluehost.me | cPanel "Main Domain"; still serves the site, not redirected |
| Database | MySQL `qybsibmy_inalltwelve`, user `qybsibmy_wilsonadmin` | Tables: `users`, `password_resets`, `login_attempts`, `voice_misses`, `chart_reads`, `teacher_students`, `practice_beats`, `lessons`, `lesson_checks` (created on first use) |
| Payments | Stripe, **not set up yet** | Until it is, the chord map is free and Subscribe is hidden |
| Analytics | Google Analytics 4 property `G-GCTM14YGJW`, through its Google tag `GTM-55NTR43Q` (managed in GA, not Tag Manager) | `assets/analytics.js` on every page. Setup steps and events: `docs/ANALYTICS.md` |
| Support email | support@inalltwelve.com | cPanel forwarder to Will's Gmail (Dec 18). Used by the contact form and privacy page |
| Domains registered | inalltwelve.com, inall12.com at Bluehost | Both expire **Dec 17, 2028**, autorenew on |

## Deploys

- `.github/workflows/deploy.yml` uploads the repository to Bluehost over FTPS on every push to `main`. You can also run it by hand from the repository's **Actions** tab, under **Deploy to Bluehost**, then **Run workflow**.
- The FTP account is `deployIA12@qyb.sib.mybluehost.me`, limited to `public_html`. It was created in Bluehost under Websites > Manage Site > Files & Access > FTP.
- The GitHub secrets (Settings > Secrets and variables > Actions) are `FTP_SERVER` = `qyb.sib.mybluehost.me`, `FTP_USERNAME`, `FTP_PASSWORD`, and `FTP_DIR` = `/`.
- Not uploaded: `.github/`, `README.md`, `CLAUDE.md`, `docs/`, `app/config.local.php` and `app/cache/` (see `exclude` in `deploy.yml`). Docs are never public.
- A deploy only changes files that are in the repository. It never touches `app/config.local.php`.

## The settings file (server only)

`public_html/app/config.local.php` was created by hand in cPanel File Manager. It holds:

- `site_url`, which should be `https://inalltwelve.com`
- the database name, user, and password
- the Stripe secret key, webhook secret, and price id (all `not-set-yet` for now). Once Stripe is set up, the price id is replaced by `stripe_price_monthly` and `stripe_price_yearly`, with optional `stripe_price_founding_yearly`, `founding_until` and `trial_days_with_teacher` (see the template)
- `mail_from`
- `chord_map_free`
- `admin_emails`: the log-in emails that can open admin pages such as `/admin/voice.php`
- `record_for`: who can record takes over the band: `admins` (default), `everyone` (approved logins) or `off`; and `takes_mb_per_user` (default 300). See `docs/RECORDING-PLAN.md`
- `anthropic_api_key`: Claude API key for reading chart photos (`/api/chart-photo.php`). Empty means the photo reader is off. Optional: `chart_photo_daily_limit` (per member, default 30) and `chart_photo_monthly_cap` (whole site, default 3,000)

The template is `app/config.local.example.php`. If this file is lost, the site shows "Site is not configured yet." To fix that, recreate it from the template and re-enter the database password.

## Site map

- `/`: homepage (`index.html`, static)
- `/chord-map/`: the fretboard map (it was called the CAGED chord map; the address stays /chord-map/). `index.php` serves `app.html`; direct requests for `app.html` are blocked
- `/chord-map/?i=bass` and `/chord-map/?i=piano`: the bass and piano versions of the same app (`docs/BASS-PIANO-PLAN.md`). The homepage is where you pick the instrument; the last one used is remembered
- `/contact.php`: contact form (name, email, topic, message; all required). Emails `SUPPORT_EMAIL` (support@inalltwelve.com, a cPanel forwarder to Will's Gmail) with Reply-To set to the sender. Spam guards: hidden honeypot field, 3-second minimum, 5 per IP per hour (`contact_sends` table, created on first use)
- `/manifest.webmanifest`, `/sw.js`, `/offline.html`, `/assets/install.js`, `/assets/icons/`: the installable app (competitor feature 3 in `docs/FEATURE-ROADMAP.md`). The manifest opens `/chord-map/` full screen (long-press shortcuts for guitar, bass, piano). `sw.js` only shows `offline.html` when there's no connection and never caches pages, logins, `/api/` or `/admin/`. `.htaccess` sends `sw.js` and the manifest with `no-cache`. Install button: map Settings > App; a one-time strip from the third visit. Bump `VERSION` in `sw.js` when the offline page changes, and `?v=` on `install.js` when it changes
- `/privacy.php`: privacy page (analytics opt-out, cookies, what we keep); linked in every footer and the map's help. Update it when data handling changes
- `/signup.php`, `/login.php`, `/logout.php`, `/forgot.php`, `/reset.php`, `/account.php`: accounts
- **Account menu** (top right of every page and of the fretboard map's app bar, `assets/account-menu.js`; bump its `?v=` when it changes): your picture or initials, name, email and role (Admin, Teacher or Student), with Account settings, Billing and membership, My students or My practice, Admin pages and Log out. Admins switch there between themselves and the test teacher or test student (the same Work as as below); a green ring and label show while they're switched. Data comes from `menu_info()` in `app/bootstrap.php` (inline on PHP pages and the map, `/api/me.php` on the static homepage)
- `/settings.php`: Account settings for the person really logged in: name, picture (shrunk to a 256px square in the browser, stored in `users.avatar`, served only to its owner by `/api/avatar.php`) and password
- `/subscribe.php`, `/billing.php`, `/stripe-webhook.php`: Stripe, inactive until it's configured
- `/app/`: shared PHP, config, and schema; blocked from the web
- `/api/voice-miss.php`: stores commands the fretboard map missed (words only)
- `/api/chart-photo.php`: reads a chart photo with Claude Haiku for approved logins and returns the chords to check (keeps no photo; logs usage in `chart_reads`)
- `/recorder/`: the four-track recorder (`recorder/recorder.js`), open to everyone with no account. Recordings stay in the visitor's browser (IndexedDB), never on our server. Linked from the map's top bar, the homepage and the installed app's shortcuts. `docs/RECORDER-PLAN.md`
- `/api/takes.php`: recorded takes (record yourself over the band, `chord-map/record.js`, `assets/take-player.js`). Files live in `app/takes/` (blocked from the web, never deployed over). Only the owner, and a linked teacher once shared, can play one; admins can't. `docs/RECORDING-PLAN.md`
- `/admin/`: the admin hub linking every admin page (with counts of logins waiting and commands to check). Admins see an "Admin" link in the header of every page and in the fretboard map's app bar; the static homepage asks `/api/me.php` whether to show it.
- `/admin/voice.php`: the missed commands, for admins listed in `admin_emails`
- `/admin/chart-reads.php`: chart photos read this month, cost so far, and why any failed, for admins
- `/admin/mail.php`: every email the site sends (contact form, new-login alerts, approvals) with whether the mail server took it, plus test buttons. Mail is sent with `-f` + `mail_from` as the envelope sender. Delivery itself shows in cPanel > Email > Track Delivery
- `/admin/accounts.php`: approve or decline new logins and switch them between teacher and student, for admins; **View as** shows the site as that person sees it, read-only
- `/admin/teachers.php`: link students to teachers. Teachers then see those students' practice on `/students.php`; students see their own on `/practice.php` (`docs/INSTRUCTOR-PLAN.md`, "Practice history")
- **Work as** (admins only; `/view-as.php` with `as=teacher|student|me`): switch to the admin test teacher or test student and use the site as them, with saving. In the map's Settings, on `/admin/`, and in the green bar at the top while switched
- `/lesson.php?student=ID` and `/lesson.php?id=ID`: a teacher writes a page of a student's Lessons (linked from the student on `/students.php`). Students read it in the **Lesson book** tab of the fretboard map (`chord-map/book.js`, `api/lessons.php`), which shows only for a student linked to a teacher (`docs/INSTRUCTOR-PLAN.md`, "Lesson book")

## Logins and who can use the chord map

Every login is a **teacher** or a **student** login, chosen at sign-up. Admins are the emails in `admin_emails` in the settings file. Since Dec 18, 2026 (`docs/INSTRUCTOR-PLAN.md`, "Logins and approval"):

- A new account starts **waiting for approval**. It can log in, but its account page says it's waiting (and, with `LOGIN_REQUIRED` on, the chord map sends it back there). Each admin gets an email per sign-up.
- An admin approves or declines it on `/admin/accounts.php`, which also switches a login between teacher and student. Approving emails the person.
- **For now the chord map is open to everyone** (Will, Dec 18): `LOGIN_REQUIRED` in `app/config.php` is `false`. Set it to `true` to turn on the rule below.
- With `LOGIN_REQUIRED` on, the chord map needs an **approved** login. Once Stripe is configured, students also need an `active` or `trialing` membership; teachers and admins don't (teachers are free).
- Accounts made before this change were kept approved, as students.
- `'chord_map_free' => true` in the settings file opens the chord map to everyone without a login. Leave it `false`.
- The `users` columns `display_name`, `role`, `status`, `status_at`, `status_by`, `is_test`, `avatar` and `avatar_at` are added by the site itself the first time they're needed (`account_columns()` in `app/bootstrap.php`); nothing to run in phpMyAdmin.

## Bluehost notes learned the hard way

- The new Bluehost dashboard hides most tools. cPanel is under **Hosting > My Plans > cPanel**.
- To add a domain to the site, use **cPanel > Domains > Create A New Domain** and keep "Share document root" checked.
- In phpMyAdmin, click the database in the left sidebar before running SQL. Otherwise you get "No database selected."
- Bluehost puts a bot check ("Just a moment…" / `humans_` cookie) in front of PHP pages and the main domain, so automated checks from outside get 403 or 409. Real browsers are fine.
- Database and FTP usernames get the account prefix `qybsibmy_`.

## Still to do

Will's to-do list and the roadmap with each feature's status are in [`docs/ROADMAP.md`](ROADMAP.md). Every doc is listed in [`docs/README.md`](README.md).
