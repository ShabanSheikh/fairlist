# FairList — Implementation Checklist

> Prefer updating the living tracker: **[../PLAN.md](../PLAN.md)** (planned vs done, backlog, owner gates).

Product: free multilingual global job search; index eligible public vacancies; Apply → original URL; ads (disabled by default).

## Slice 0 — Foundation
- [x] Repo scaffold (Next.js TS, Python worker, Postgres, Docker Compose, Playwright)
- [x] .env.example, migrations, health/readiness
- [x] Fixture HTTP source + Mailpit

## Slice 1 — First vacancy lifecycle (acceptance gate)
- [x] Ingest fixture vacancy → DB
- [x] Search + filters find it in browser
- [x] Apply → exact fixture URL
- [x] Close at source → worker → disappears everywhere
- [x] Independent active vacancy stays visible

## Slice 2 — Ingestion & lifecycle completeness
- [x] Source registry + operator review workflow (fixture seeded; operator UI)
- [x] Canonical vs listings vs crawl runs; idempotent import
- [x] Closure signals, stale window, mass-drop guard, opt-outs
- [x] robots/rate limits/crawler identity

## Slice 3 — Candidate experience
- [x] Search, shareable filters, pagination, a11y (e2e + mobile)
- [x] Strict filters with unspecified semantics
- [x] Bookmarks/saved searches local; alerts + unsubscribe (Mailpit capture)
- [x] Report job; match explanation

## Slice 4 — Ads/SEO/privacy/ops
- [x] Ads off by default; mock placement; consent path
- [x] Canonicals, sitemap, JobPosting markup rules
- [x] Operator console (server-side auth, bootstrap token)
- [x] CI, backup/restore, rollback docs, release report

## Slice 5 — Hardening & evidence
- [x] Extraction/matching cases, consistency helpers, defensive checks (unit + e2e)
- [x] Production rehearsal (lint/types/unit/e2e/build/smoke)
- [~] Performance: 10k measured; 100k@20VU unverified
- [ ] Live source rights review (blocked on owner)
- [ ] Public deploy / real ads (blocked on owner)
