# Privacy notes (draft — owner review)

**Owner action required:** confirm applicable jurisdictions (EU/UK GDPR, Canada PIPEDA, US state laws, etc.) before production launch.

## Current product behavior

- Job alerts: email + search query fingerprint stored in Postgres; verification via token link; unsubscribe token deletes subscription.
- Job reports: reason + optional details + hashed IP (`ip_hash`) — no account required.
- Metrics: optional `return_visit` and search events; analytics disabled by default (`ANALYTICS_ENABLED=false`).
- Bookmarks and saved searches: **browser localStorage only** — not synced to server.
- Operator sessions: iron-session cookie; password bcrypt-hashed in `operators` table.

## Questions for owner

1. Lawful basis and privacy notice copy for alert emails and reports.
2. Data retention periods for reports, metrics, crawl logs, and alert subscriptions.
3. DPA / subprocessors if hosting email or analytics outside first-party infra.
4. Cross-border transfer assessments if DB or SMTP regions differ from users.
5. Consent model for ads when `ADS_ENABLED=true` and `ADS_REQUIRE_CONSENT=true`.