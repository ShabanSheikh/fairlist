# FairList Release Report

**Product:** FairList — free multilingual-capable global job search  
**Revision:** `ddd9fa9` on `main` (https://github.com/ShabanSheikh/fairlist) — tested suites recorded against this branch; re-run CI on tip after pull  
**Report date:** 2026-12-02  
**Environment:** local disposable stack on developer workstation (Docker Postgres 16, Mailpit, fixture HTTP source, Next.js production build, Python 3.12 worker)  
**Public deployment:** **not performed** (repository published; app not deployed to staging/production)

## Readiness (independent)

| Dimension | Status | Notes |
|-----------|--------|-------|
| Engineering readiness | **Ready for ad-free local/staging pilot** | Lifecycle, search, Apply, closure propagation, operator bootstrap, CI, backup/restore scripts verified locally |
| Live inventory readiness | **Blocked** | Only disposable fixture source is commercially cleared for testing. No live public sources have completed rights review. |
| Ad readiness | **Blocked** | `ADS_ENABLED=false` by default. Mock/layout path exists. Real tags require owner publisher approval, consent config, and Level C approval. |
| Public launch | **Blocked** | Essential live sources, production env/secrets, and production observations remain unverified. |

## Commands actually run (local)

```bash
docker compose up -d db mailpit fixture-source
cd worker && uv venv && uv pip install -e ".[dev]"
DATABASE_URL=... ALLOW_LOCAL_SOURCES=true FIXTURE_SOURCE_BASE=http://127.0.0.1:8099 \
  python -m fairlist_worker once
# Close fixture → once → vacancy closed; peer openings stayed active
cd apps/web && npm ci && npm run lint && npm run typecheck && npm test && npm run build
cd /home/sheikh/fairlist && npm run test:e2e
tests/integration/lifecycle.sh
# Perf seed (see Performance): seed-perf --count 10000 (target 100k left unverified if OOM/time)
```

## Check results

| Check | Result | Evidence |
|-------|--------|----------|
| Worker unit (pytest) | **PASS** 12/12 | `docs/evidence/LOCAL_RUN.md` |
| Web unit (vitest) | **PASS** 18/18 | same |
| Web lint / typecheck / production build | **PASS** | same |
| Integration lifecycle script | **PASS** | `tests/integration/lifecycle.sh` |
| Playwright e2e (desktop + mobile) | **PASS** 13/13 | search/Apply, closure, strict filters, bookmarks, report, ads-off, operator forbid, mobile |
| Production startup smoke | **PASS** via Playwright `webServer` | e2e config |
| Backup / restore scripts | **Present** | `scripts/backup.sh`, `scripts/restore.sh` (CONFIRM=yes) |
| App rollback instructions | **Present** | `scripts/rollback.md` |
| Real ad tags in tests | **None** | `ADS_ENABLED=false` |
| Live external source smoke | **Not run** | Pending rights review |
| Staging / production deploy | **Not done** | — |

## Performance

| Item | Value |
|------|-------|
| Suggested target | 100,000 active jobs; p95 search &lt; 500 ms @ 20 concurrent users for 5 minutes |
| Hardware | Linux workstation, 12 cores, ~16 GiB RAM (~2 GiB free during run) |
| Dataset actually used | **10,006** active jobs (`seed-perf --count 10000` + fixtures) |
| Measured (local) | 40 sequential HTTP `/search` samples after production `next start`: **p50 41.2 ms, p95 59.3 ms, max 437.8 ms, errors 0** |
| Concurrent 20-VU / 5 min | **Not run** (memory constraint) |
| 100k corpus target | **Unverified** — do not treat the 10k run as meeting the 100k target |
| Denominators for ops metrics | Defined in `docs/OPERATIONS.md` / `docs/PRIVACY_NOTES.md` |

Weekly live Apply accuracy target (operational, not a local claim): **≥ 98/100** sampled Apply links reach the exact live vacancy. Synthetic results are separate from live quality claims.

## Source review status

| Source | Review | Commercial use | Enabled |
|--------|--------|----------------|---------|
| `local-fixture` | Approved for disposable CI/dev only | Cleared for test content owned by FairList | Yes (local) |
| Any real public career site | **Not reviewed** | **Not cleared** — do not invent rights | No |

See `docs/SOURCE_REVIEW.md`.

## Known defects / gaps

1. Live source registry empty pending legal/commercial review.
2. Operator UI: pause/resume + read dashboards; some mutation workflows still thin.
3. Alert verification email works in Mailpit capture mode; production ESP not configured.
4. Relevance sort depends on `pg_trgm` (installed in `001_init.sql`).
5. Full 100k / 20-VU perf target may remain unverified on memory-constrained hosts — do not treat a smaller run as meeting the larger target.
6. Jurisdiction-specific consent/legal questions flagged for owner in `docs/PRIVACY_NOTES.md`.

## Security notes (local verification)

- Unprivileged users cannot access operator mutations (e2e).
- Apply redirects only to stored URLs whose host is on `approved_apply_hosts`.
- Ads/analytics off by default; no real ad network requests in e2e.
- No default production operator password; bootstrap token required once.

## Release decision

**Ship:** ad-free **engineering pilot** on disposable/staging infrastructure is appropriate after copying `.env.example` → env, rotating secrets, and completing operator bootstrap.

**Do not claim:** public launch, live inventory quality, ad monetization readiness, or production deployment — those remain blocked until owner approvals and live verification.
