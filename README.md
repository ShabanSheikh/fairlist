# FairList

Free, multilingual-capable global job search. FairList indexes eligible public vacancies independently; Apply opens the exact original vacancy URL. Display ads are the intended launch revenue model and stay **disabled by default**.

Stack: Next.js (TypeScript) · Python ingestion worker · PostgreSQL · Docker Compose · Playwright.

## Fresh setup

```bash
git clone git@github.com:ShabanSheikh/fairlist.git && cd fairlist
cp .env.example .env
# Set OPERATOR_SESSION_SECRET and a one-time OPERATOR_BOOTSTRAP_TOKEN.
# There is no default production password.

docker compose up -d db mailpit fixture-source

cd worker && python3 -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
DATABASE_URL=postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist \
ALLOW_LOCAL_SOURCES=true FIXTURE_SOURCE_BASE=http://127.0.0.1:8099 \
python -m fairlist_worker once

cd ../apps/web && npm ci
DATABASE_URL=postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist npm run build
DATABASE_URL=postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist npm run start
# http://127.0.0.1:3000
```

From repo root (Playwright + workspaces):

```bash
npm install
npm run services:up
npm run test:worker
npm run test:unit
npm run build
npm run test:e2e
./tests/integration/lifecycle.sh
```

Mailpit UI: http://127.0.0.1:8025 · Fixture source: http://127.0.0.1:8099

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run services:up` | Postgres, Mailpit, fixture source |
| `npm run dev:web` | Next dev server |
| `npm run dev:worker` | Worker crawl loop |
| `npm run test:e2e` | Playwright against production build |
| `./scripts/backup.sh` | `pg_dump` to `backups/` |
| `CONFIRM=yes ./scripts/restore.sh <file>` | Restore into configured DB only |

## Operator

Set `OPERATOR_BOOTSTRAP_TOKEN` once, create the first operator at `/operator`, then remove or rotate the token.

## Docs

- [PLAN.md](PLAN.md) — **plan & progress tracker** (planned vs done; update as you ship)
- [docs/SETUP.md](docs/SETUP.md)
- [docs/OPERATIONS.md](docs/OPERATIONS.md)
- [docs/RELEASE_REPORT.md](docs/RELEASE_REPORT.md)
- [docs/PRIVACY_NOTES.md](docs/PRIVACY_NOTES.md)
- [docs/SOURCE_REVIEW.md](docs/SOURCE_REVIEW.md)
- [scripts/rollback.md](scripts/rollback.md)

## Release posture

Engineering pilot (ad-free, fixture/staging) can proceed from a tested revision. **Public launch, live inventory, and ads remain blocked** until source rights review and owner approvals — see the release report.