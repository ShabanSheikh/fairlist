# Rollback checklist

1. Identify last known-good web build and worker image/tag.
2. Pause worker loop (`docker compose stop worker` or process supervisor).
3. Redeploy web + worker to previous version **only** — do not drop or recreate Postgres volume.
4. Hit `/api/ready` and run one `fairlist_worker once` against staging first if possible.
5. Resume worker loop.
6. If schema/code mismatch caused data errors, restore DB from `backups/` using `scripts/restore.sh` with `CONFIRM=yes` during a maintenance window (not as a substitute for app rollback when data is fine).