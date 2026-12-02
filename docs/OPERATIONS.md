# FairList operations

## Exact commands (non-destructive defaults)

### Fresh setup

```bash
cp .env.example .env
# Set OPERATOR_SESSION_SECRET and a one-time OPERATOR_BOOTSTRAP_TOKEN
docker compose up -d db mailpit fixture-source
cd worker && python3 -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
DATABASE_URL=postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist \
ALLOW_LOCAL_SOURCES=true FIXTURE_SOURCE_BASE=http://127.0.0.1:8099 \
python -m fairlist_worker once
cd ../apps/web && npm ci && npm run build && npm run start
```

### Migrations

Schema is applied via `db/migrations/*.sql` on first Postgres volume init (`docker-entrypoint-initdb.d`). For an existing empty database:

```bash
PGPASSWORD=fairlist_dev psql -h 127.0.0.1 -p 5433 -U fairlist -d fairlist -f db/migrations/001_init.sql
```

### Web + worker

```bash
# Web (production)
cd apps/web && npm run build && npm run start

# Worker once / loop
cd worker && . .venv/bin/activate
python -m fairlist_worker once
python -m fairlist_worker run --interval 60
```

### Testing

```bash
npm run test:unit
npm run test:worker
npm run build && npm run test:e2e
tests/integration/lifecycle.sh
```

### Backup / restore

```bash
./scripts/backup.sh                 # writes backups/fairlist-*.sql.gz
CONFIRM=yes ./scripts/restore.sh backups/fairlist-YYYYMMDD.sql.gz
```

Restore requires `CONFIRM=yes` and targets the configured `DATABASE_URL` only.

### Rollback

See `scripts/rollback.md`. Prefer deploying the previous app image/commit while keeping forward-compatible migrations. A failed crawl must not take down search (worker is isolated).

## Health

- `GET /api/health` — process up
- `GET /api/ready` — database reachable

## Metrics denominators

| Metric | Numerator | Denominator |
|--------|-----------|-------------|
| Searches with useful results | search events with result_count &gt; 0 | total search events |
| Zero-result searches | result_count = 0 | total search events |
| Return visits | sessions with prior `fairlist_visit` marker | total sessions (client) |
| Outbound Apply clicks | apply redirect successes | job detail views **or** search impressions (report both; do not conflate) |
| Closure delay | time from source closure signal to local `closed` | closures with known signal time |
| Cost per 1,000 recently verified jobs | infra cost in period | (jobs with last_verified_at in period) / 1000 |
| Gross ad revenue per 1,000 pageviews | ad revenue | total site pageviews / 1000 |

Distinguish **unavailable** (not instrumented / ads off) from measured **zero**.

## Operator

1. Set `OPERATOR_BOOTSTRAP_TOKEN` (long random) in env — **no default production password**.
2. Open `/operator`, create first operator with the token.
3. Remove or rotate the bootstrap token.
4. Pause/resume sources from the dashboard; inspect crawl history, reports, opt-outs.
