# Setup

## Requirements

- Docker (Postgres 16, Mailpit, fixture-source)
- Node 20+
- Python 3.12+ with `uv` or venv
- `psql`, `pg_dump` for ops scripts

## Environment

Copy `.env.example` to `.env`. Key values:

| Variable | Local default |
|----------|----------------|
| `DATABASE_URL` | `postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist` |
| `FIXTURE_SOURCE_BASE` | `http://127.0.0.1:8099` |
| `ALLOW_LOCAL_SOURCES` | `true` (local/CI only) |
| `ADS_ENABLED` | `false` |
| `EMAIL_MODE` | `capture` (Mailpit) |
| `OPERATOR_BOOTSTRAP_TOKEN` | Required once for first operator |
| `OPERATOR_SESSION_SECRET` | ≥32 characters |

## Database

Compose mounts `db/migrations/001_init.sql` into `docker-entrypoint-initdb.d` on first volume create. To apply manually:

```bash
psql "$DATABASE_URL" -f db/migrations/001_init.sql
```

## Worker

```bash
cd worker
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
set -a && source ../.env && set +a
python -m fairlist_worker once   # single crawl
python -m fairlist_worker run    # loop
```

## Web

```bash
cd apps/web
npm install
npm run dev        # development
npm run build && npm run start   # production (e2e)
```

## E2E prerequisites

Playwright `globalSetup` assumes **Postgres**, **fixture-source**, and **at least one worker ingest** already ran. CI runs `build` then `test:e2e` with `webServer` starting `next start` on port 3000.

```bash
npm install          # repo root — installs @playwright/test
npx playwright install chromium
npm run build
npm run test:e2e
```