# In All Twelve

The inalltwelve.com site: a static homepage, the fretboard map at /chord-map/ for guitar, bass and piano (it was called the CAGED chord map), the recorder at /recorder/, teacher and student logins, and Stripe subscriptions (not switched on yet). Runs on Bluehost shared hosting (Apache, PHP 8, MySQL). Every push to `main` deploys by FTPS through GitHub Actions.

Full record of how hosting, domains, deploys and the database are set up: [docs/SETUP.md](docs/SETUP.md). Every doc: [docs/README.md](docs/README.md). Status and to-do: [docs/ROADMAP.md](docs/ROADMAP.md).

## Layout
- `index.html`: homepage
- `chord-map/`: the chord map (`app.html`), served through `index.php` (open to everyone for now; one setting, `LOGIN_REQUIRED`, makes it need an approved login)
- `signup.php`, `login.php`, `logout.php`, `forgot.php`, `reset.php`, `account.php`: accounts
- `subscribe.php` (Stripe Checkout), `billing.php` (Stripe customer portal), `stripe-webhook.php` (keeps membership status in sync)
- `app/`: shared code, config and database schema; blocked from the web by `app/.htaccess`

## One-time setup
1. **Bluehost database.** cPanel > MySQL Databases: make a database and a user with all privileges. Open phpMyAdmin and run `app/schema.sql`.
2. **Stripe.** Make a Product with a monthly Price and copy the price id (`price_...`). Under Developers > Webhooks add the endpoint `https://inalltwelve.com/stripe-webhook.php` with the events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, and copy its signing secret (`whsec_...`). Turn on the customer portal under Settings > Billing > Customer portal. Start in test mode.
3. **Config on the server.** In cPanel File Manager, copy `app/config.local.example.php` to `app/config.local.php` in public_html and fill it in. It is never in the repository.
4. **GitHub secrets** (repo Settings > Secrets and variables > Actions): `FTP_SERVER` (e.g. `ftp.inalltwelve.com`), `FTP_USERNAME`, `FTP_PASSWORD` from a cPanel FTP account, and `FTP_DIR` (e.g. `/public_html/`, ending in a slash).
5. **Domains.** inalltwelve.com as the primary domain, inall12.com as an alias (parked) domain; `.htaccess` sends every other host name to https://inalltwelve.com. Turn on Bluehost's free SSL for both.

The chord map is open to everyone for now (`LOGIN_REQUIRED` is `false` in `app/config.php`). With it on, the map needs an approved teacher or student login (admins approve them at `/admin/accounts.php`). Details: "Logins" in [docs/SETUP.md](docs/SETUP.md).
