# Local run evidence

## Template

| Step | Command | Expected |
|------|---------|----------|
| Services | `docker compose up -d db mailpit fixture-source` | containers healthy |
| Ingest | `cd worker && python -m fairlist_worker once` | jobs in DB |
| Unit | `npm run test:unit` | vitest pass |
| Worker | `npm run test:worker` | pytest pass |
| Build | `npm run build` | Next production build |
| E2E | `npm run test:e2e` | Playwright green |
| Integration | `tests/integration/lifecycle.sh` | exit 0 |

## Actual run — 2026-12-02 (sheikh workstation)

```bash
# Services already up: db :5433, mailpit, fixture-source :8099
cd /home/sheikh/fairlist
docker compose build fixture-source && docker compose up -d fixture-source   # apply route fix

npm run test:unit          # 18 passed
npm run test:worker        # 12 passed
cd apps/web && npm run build
cd /home/sheikh/fairlist && npm run test:e2e   # 13 passed (chromium + mobile project)
tests/integration/lifecycle.sh                 # lifecycle.sh OK
```

| Suite | Pass | Fail |
|-------|------|------|
| Vitest (web) | 18 | 0 |
| Pytest (worker) | 12 | 0 |
| Playwright e2e | 13 | 0 |
| integration/lifecycle.sh | — | 0 (exit 0) |

### Bugfixes surfaced during verification

- Search count query param mismatch when `q` + relevance sort (`whereParamCount` slice).
- Fixture `/jobs/{id}/apply` routing (apply handler before generic `/jobs/`).
- `validateApplyUrl` allows operator-approved loopback hosts for fixture apply.
- Experience filter uses `experience_years_min <= filter` for entry-level strict cases.

### Performance sample — 2026-12-02

```bash
python -m fairlist_worker seed-perf --count 10000
# active jobs = 10006
# Production next start; 40 sequential /search requests (not 20-VU load):
# n=40 errors=0 p50=41.2ms p95=59.3ms max=437.8ms
# 100k @ 20 concurrent / 5 min: UNVERIFIED
```
