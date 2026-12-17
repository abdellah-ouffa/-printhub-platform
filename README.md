# PrintHub

Printing-company website and content platform built with Next.js, React, Payload and PostgreSQL. The public website supports French, Arabic with RTL layouts, and English.

## Requirements

- Docker with Compose.
- Node.js matching the version specified in `package.json` when running tools outside Docker.

## Local setup

Run from the project directory:

```powershell
node scripts/create-env.mjs
docker compose build
docker compose up -d --wait app
docker compose --profile demo run --rm demo-import
```

The website is available at `http://localhost:3000`; the staff admin is at `http://localhost:3000/admin`. Disposable development credentials are generated in `.env`. Keep this file private. The environment generator preserves an existing configuration.

Stop the application with `docker compose down`. Do not add `--volumes` unless you intend to delete the local database and uploaded files.

## Structure

- `src/app`: localized pages, server endpoints and admin routes.
- `src/components`: website and admin interface components.
- `src/domains`: business rules, content models, permissions and data access.
- `src/migrations`: versioned database migrations.
- `src/messages`: localized interface text.
- `public` and `brand-source`: website and brand assets.
- `demo-content` and `src/import`: development content and import utilities.
- `tests` and `e2e`: unit, database, API and browser tests.
- `ci`, `.github`, `security`, `docker` and `deploy`: verification and runtime configuration.

## Content and access

Staff manage services, galleries, articles, campaigns, offers, client references and business settings through Payload. Public queries enforce publication, visibility, translation and release rules. Demo mode is intended for development and disables indexing.

Administrators manage accounts and destructive actions; editors manage content; sales staff manage enquiries and private artwork. Customer accounts have separate permissions and can view their own request summaries.

Contact messages and quote requests are persisted in PostgreSQL. Attachments are kept in private storage and served to authorized staff. Public marketing images use a separate media pipeline. Enquiry persistence is independent of email delivery.

## Verification

GitHub Actions runs quality checks, unit/database tests, production builds, fresh and upgrade migrations, browser/API and reverse-proxy tests, secret scanning, static analysis, dependency audits and runtime image scanning. Its final `Required checks` job requires every mandatory job to succeed.

```sh
npm ci
npm run verify
npm run check:licenses
npm run build
```

Database integration tests require an isolated test database. Browser suites require a disposable stack, generated test settings and a second app instance. Do not run mutation tests against company content.

From a shell with Docker and Node available:

```sh
node ci/create-env.mjs ci/.env.ci
PRINTHUB_COMPOSE_PROJECT=printhub-ci sh ci/start-stack.sh
```

The CI workflow supplies the required database, instance, browser and report settings. It rejects unexpected skips and passing-on-retry results. Security exceptions are scoped and dated under `security/`; a passing audit does not mean all advisories are fixed.

## Runtime configuration

Use `.env.example` as the configuration reference. Keep the app port private behind a TLS reverse proxy and configure exact trusted proxy addresses. The application uses a restricted database role; migrations use a separate owner role. Preserve the database and storage volumes and provide off-host backups before production.

## Staff email alerts

New contact messages and quote requests record a notification event in the same database transaction as the enquiry. A separate worker sends one branded alert per staff recipient; the public form never waits for SMTP. Administrators choose recipients, language and enablement under Administration > Email alerts. Sales staff see a sanitised delivery status on each enquiry and can request a retry. Staff choose their interface language from the admin header; it is stored in the browser and is separate from the content language used to edit localised fields.

Delivery is disabled by default. Every message is checked at the final transport boundary: only addresses listed in `EMAIL_ALLOWED_RECIPIENTS` can receive mail, callers cannot add CC, BCC, envelope or raw options, and Payload account emails such as password recovery are never sent. Sends are paced across workers by `EMAIL_HOURLY_LIMIT` and `EMAIL_DAILY_LIMIT`; set them below the provider allowance.

- `EMAIL_MODE=smtp` sends through `EMAIL_SMTP_HOST` with TLS and certificate verification (implicit TLS on port 465, required STARTTLS otherwise). Supply `EMAIL_SMTP_PASSWORD` only through ignored runtime secrets.
- `EMAIL_MODE=catcher` sends plain SMTP to an internal test catcher named by `EMAIL_CATCHER_HOST`. It is used by CI and is never exposed publicly.

Start the worker explicitly after migrations:

```sh
docker compose --profile notifications up -d notifications
```

The worker claims jobs with expiring leases, so several instances can run safely. It stops gracefully on `SIGTERM`. SMTP acceptance is not proof of inbox delivery, and an interrupted send whose outcome is unknown is marked for staff review instead of being resent automatically.

SMTP credentials belong to the worker only; the web application does not need them. Each running worker records a non-secret heartbeat (mode and last signal, every 30 seconds) that the enquiry screen shows as the delivery service status. After two minutes without a signal the service is shown as silent, whatever earlier deliveries recorded. A staff retry re-queues failed, held, blocked or cancelled alerts whenever routing is enabled with recipients; it is refused with `409` only when alerts are paused or have no recipient, and an uncertain outcome must be checked in the inbox before it can be retried.

Network failures and temporary refusals are retried with backoff up to a fixed number of attempts. A recognised provider hourly-limit reply pauses all sending for an hour without spending those attempts and is retried automatically, up to a bounded number of waits. Alerts held while delivery was switched off, cancelled deliveries and accepted deliveries are never resumed automatically; staff send held or failed alerts again from the enquiry.

Staff MFA, malware scanning, operational monitoring and backup automation still require production work. Google sign-in remains suspended pending safe account linking. The live apparel customizer is not implemented. This repository does not claim production certification or measured traffic capacity.
