# FairList — Plan & Progress

**Purpose:** Living plan of what we agreed to build, what is done, and what remains.  
**How to use:** Update checkboxes and status columns as work lands. Prefer `[x]` done, `[~]` partial, `[ ]` not started, `[!]` blocked on owner/external.  
**Last updated:** 2026-12-03  
**Repo:** https://github.com/ShabanSheikh/fairlist  
**Related:** [docs/RELEASE_REPORT.md](docs/RELEASE_REPORT.md) · [docs/IMPLEMENTATION_CHECKLIST.md](docs/IMPLEMENTATION_CHECKLIST.md) · [docs/SOURCE_REVIEW.md](docs/SOURCE_REVIEW.md)

---

## Product intent (unchanged)

Build a free, multilingual-capable **global job search engine** for all professions.

| Principle | Detail |
|-----------|--------|
| Indexing | Eligible public vacancy sources, independently — no employer/platform partnerships required |
| Apply | Always to the exact original vacancy or approved application URL |
| Revenue (launch) | Display advertising — **disabled until owner approval** |
| Optimize for | Successful searches, accurate matches, live destinations, repeat visits |
| Not in scope (priority) | CV builders, ATS scores, recruiter dashboards, paid listings, native applications |
| Design | Original FairList UI — The Briefed is a competitor **reference only** (do not copy) |

---

## Status summary

| Area | Status | Notes |
|------|--------|-------|
| Engineering (local/staging pilot, ad-free) | **Done enough to pilot** | Lifecycle, search, Apply, tests, CI verified locally |
| Live inventory | **Blocked** | No real source commercially cleared |
| Ads | **Blocked** | `ADS_ENABLED=false`; needs publisher + consent + owner OK |
| Public launch / production deploy | **Blocked** | Not deployed; env/sources/checks incomplete |
| Performance target (100k @ 20 VU) | **Partial** | 10k corpus measured; full target unverified |

---

## Execution slices

### Slice 0 — Foundation

| Item | Status | Notes |
|------|--------|-------|
| Next.js + TypeScript web app | [x] | `apps/web` |
| Python ingestion worker | [x] | `worker/` |
| PostgreSQL schema + migrations | [x] | `db/migrations/001_init.sql` |
| Docker Compose (db, Mailpit, fixture) | [x] | `docker-compose.yml` |
| Playwright browser tests | [x] | `tests/e2e` |
| `.env.example`, health/ready | [x] | `/api/health`, `/api/ready` |
| Locked dependencies | [x] | npm lock + worker `uv.lock` / `requirements.txt` |

### Slice 1 — First vacancy lifecycle (acceptance gate)

| Item | Status | Notes |
|------|--------|-------|
| Fixture HTTP source (mutable during tests) | [x] | `:8099` |
| Ingest live fixture → DB | [x] | `fairlist_worker once` |
| Find via filters in browser | [x] | e2e + manual |
| Apply → exact fixture vacancy URL | [x] | host allowlist enforced |
| Close at source → worker → disappears | [x] | e2e + integration script |
| Independent active vacancy stays visible | [x] | verified |

### Slice 2 — Ingestion & vacancy lifecycle

| Item | Status | Notes |
|------|--------|-------|
| Source registry fields (domain, terms, rights, rate, freshness, removal contact, …) | [x] | `sources` table |
| Enable only when commercial use cleared | [x] | DB constraint + review status |
| Auto-discover candidate domains → pending review | [~] | `discovered_domains` table exists; discovery crawl thin |
| Respect robots, rate limits, backoff, identifiable UA | [x] | worker HTTP + robots modules |
| Prefer structured data; source-specific parse fallback | [~] | Fixture JSON path solid; HTML/JSON-LD fallback limited |
| Canonical vacancies vs source listings vs crawl runs | [x] | |
| Idempotent, transactional, retry-safe imports | [x] | |
| Stable requisition IDs + location; no title-only merge | [x] | same-title A/B kept separate |
| Closure: explicit, deadline, removed, filled-on-200, generic redirect | [x] | covered in worker + tests |
| Complete-snapshot reconciliation only; partial pages retry | [x] | |
| Mass-drop quarantine | [x] | unit tested |
| Stale hide after freshness window | [x] | |
| Opt-outs durable across recrawls | [x] | |
| Propagate closure to search, detail, Apply, alerts, sitemap/markup | [~] | search/detail/Apply/alerts covered; cache layer N/A locally |
| Closed source disables Apply; employer closure suppresses mirrors | [~] | Apply closed path done; mirror suppress basic |

### Slice 3 — Candidate experience

| Item | Status | Notes |
|------|--------|-------|
| Fast mobile + desktop search | [x] | |
| Shareable filter URLs, back/forward, pagination, sort, counts | [x] | |
| Accessible controls, loading + empty states | [x] | |
| Country / region / city / category | [x] | country & category pages when inventory exists |
| Unicode; original-language titles; original currency/period | [x] | |
| English default UI; localizable labels | [~] | `lib/i18n.ts` structure; not multi-locale UI yet |
| Filters: workplace, residence, remote/hybrid/onsite, relocation, visa, profession, employer, skills, experience, seniority, ad/work language, employment type, salary disclosed, posted date | [~] | Full set in search lib/URL; form UI exposes core subset |
| No unsafe inference (remote≠worldwide, senior≠years, etc.) | [x] | |
| Missing = unspecified; strict + include-unknowns | [x] | |
| Do not rank incomparable salaries as equivalent | [x] | |
| Result match explanation; salary or undisclosed; dates; source; Apply; report | [x] | |
| Apply without registration or ad interstitial | [x] | |
| Local bookmarks + saved searches (no registration) | [x] | localStorage |
| New-since-last-visit boundary | [x] | |
| Verified-email alerts + unsubscribe; dedupe; recheck at send | [~] | Mailpit capture works; production ESP not configured |
| Operator: pause/resume, crawl history, stale/fail rates, dedupe review, reports, removals | [~] | pause/resume + read dashboards; mutations still thin |
| Operator auth server-side; first setup via bootstrap token (no default prod password) | [x] | |

### Slice 4 — Ads, SEO, privacy, ops

| Item | Status | Notes |
|------|--------|-------|
| Ads + nonessential analytics off by default | [x] | |
| Labeled, layout-stable ad slot; consent / no-consent path | [~] | Mock/placeholder; real tags blocked |
| No ads on Apply / empty / expired / redirect | [x] | |
| Canonical URLs, metadata, sitemaps; no arbitrary filter index | [x] | |
| Country/category pages only with inventory | [x] | |
| JobPosting markup only when eligible + rights + fields | [x] | |
| Privacy-conscious metrics + denominators documented | [x] | `docs/OPERATIONS.md` |
| Privacy/removal routes; jurisdiction flags for owner | [x] | `docs/PRIVACY_NOTES.md` |
| Untrusted HTML/URLs; SSRF guards; Apply from approved hosts | [x] | |
| Admin auth, secrets, redacted logs posture | [~] | auth + env; deepen audit logging later |
| CI, health, structured logs, worker heartbeat, backup/restore, rollback docs | [~] | CI + backup/restore + rollback present; heartbeat in crawl_runs |
| Failed crawl must not take down search | [x] | isolated worker |

### Slice 5 — Tests & evidence

| Item | Status | Notes |
|------|--------|-------|
| Lifecycle browser + integration | [x] | |
| Extraction/matching cases (multilingual, accents, skills, remote CA, worldwide, entry+3y, undisclosed salary, deadlines) | [~] | Strong unit + e2e strict filters; expand remaining edge cases as needed |
| Consistency/recovery (reimport, overlap, reopen, mirrors, 429, timeout, filled, redirect, mass-drop, stale, opt-out) | [~] | Core helpers + mass-drop/SSRF/robots tested; more integration scenarios optional |
| Browser: keyboard, mobile, URL share, back, empty, report, bookmarks, alerts | [~] | Most covered in Playwright; deepen keyboard/alert e2e if needed |
| Ads off by default in tests; mock layout | [x] | |
| Defensive: operator forbidden, safe markup, URL reject | [x] | |
| Lint, types, unit, integration, e2e, production build smoke | [x] | see release evidence |
| Backup → restore count/record compare | [~] | scripts exist; formal restore drill optional |
| Perf: 100k active, p95 &lt; 500ms @ 20 concurrent / 5 min | [~] | **10,006** jobs; sequential p95 ~59ms; 100k/20VU **unverified** |
| Weekly live Apply audit ≥ 98/100 | [ ] | Needs live inventory |

---

## Owner / external gates (do not invent clearance)

| Gate | Status | Action |
|------|--------|--------|
| Paid services / infra spend | [!] | Owner approval |
| Public deployment | [!] | Owner approval + staging first |
| Real ad tags / publisher account | [!] | Owner approval + consent setup |
| Production email provider | [!] | Owner approval |
| First live source commercial-use review | [!] | Document in `docs/SOURCE_REVIEW.md`; enable only when cleared |
| Material architecture / monetization / privacy changes | [!] | Owner approval |
| Domain + branding finalization | [!] | Still placeholder (`fairlist.example` bot URL, etc.) |

---

## Near-term backlog (suggested order)

Use this list for day-to-day progress; check off as completed.

1. [ ] Complete rights review for **first real** public source (or keep fixture-only pilot)
2. [ ] Expand search filter **UI** to match full URL/lib filter set
3. [ ] Harden operator mutations (opt-out CRUD, discovered-domain approve/reject, re-review)
4. [ ] Production ESP for alerts (still testable via Mailpit locally)
5. [ ] Formal backup→restore drill with recorded counts in `docs/evidence/`
6. [ ] Perf: seed **100k** on capable host + 20-VU / 5 min report (or document smaller ceiling)
7. [ ] Staging deploy rehearsal (owner-approved host) — no public launch claim without it
8. [ ] Wire discovery from reviewed career indexes/sitemaps into `discovered_domains`
9. [ ] Multi-locale UI labels beyond English default
10. [ ] Live Apply accuracy sampling process (≥98/100 target) once inventory exists

---

## Decisions already made (routine)

| Decision | Choice |
|----------|--------|
| Product name | FairList |
| Web | Next.js 15 App Router + TypeScript + Tailwind |
| Worker | Python 3.12 |
| DB | PostgreSQL 16 |
| Local email capture | Mailpit |
| Browser tests | Playwright |
| Default ads | Off (`ADS_ENABLED=false`) |
| Auth for candidates | None required |
| First operator | `OPERATOR_BOOTSTRAP_TOKEN` (no default password) |

---

## How we mark progress

1. Flip the matching checkbox / status in this file in the same PR as the work.
2. Add a one-line note under **Notes** if partial (`[~]`).
3. Append a short dated bullet under **Changelog** below.
4. When releasing, refresh [docs/RELEASE_REPORT.md](docs/RELEASE_REPORT.md) — do not claim deploy/live/ads readiness that was not verified.

### Changelog

- **2026-12-02** — Initial build: foundation through ad-free pilot path; fixture lifecycle green; tests 18 vitest / 12 pytest / 13 playwright; repo published; live sources & ads & public launch blocked.
- **2026-12-03** — Added this `PLAN.md` as the ongoing plan/progress tracker.
