#!/usr/bin/env bash
# Non-destructive pg_dump into backups/ with timestamp.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="${ROOT}/backups"
mkdir -p "${BACKUP_DIR}"

DATABASE_URL="${DATABASE_URL:-postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="${BACKUP_DIR}/fairlist-${STAMP}.sql.gz"

echo "Backing up to ${OUT} (read-only dump)"
pg_dump "${DATABASE_URL}" --no-owner --no-acl | gzip > "${OUT}"
echo "Done: ${OUT}"