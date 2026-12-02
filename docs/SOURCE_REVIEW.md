# Source review

## Fixture source (`local-fixture`)

The HTTP server under `fixtures/source` serves **disposable test vacancies only**. Migration `001_init.sql` seeds `sources` with `commercial_use_cleared=true` and `review_status=approved` **for this fixture slug in dev/CI only**.

This does **not** grant syndication or commercial display rights for any real employer site. Before enabling a live source:

1. Complete operator review (`review_status`, `terms_notes`, `license_notes`).
2. Record `approved_apply_hosts`, attribution, and removal contact.
3. Set `commercial_use_cleared` and `syndication_rights` only when legal review confirms.
4. Never invent or assume rights for third-party job boards or company career pages.

## Production ingestion

- Respect `robots.txt` and rate limits (`WORKER_CONCURRENCY_PER_HOST`).
- Honour opt-outs in `source_opt_outs`.
- Closure at source must drive `canonical_vacancies.status` and apply state — see worker ingest tests.