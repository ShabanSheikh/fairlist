#!/usr/bin/env bash
# Restore a gzip SQL dump into DATABASE_URL. Requires CONFIRM=yes.
set -euo pipefail

if [[ "${CONFIRM:-}" != "yes" ]]; then
  echo "Refusing to restore: set CONFIRM=yes" >&2
  exit 1
fi

if [[ $# -lt 1 ]]; then
  echo "Usage: CONFIRM=yes DATABASE_URL=... $0 <backup.sql.gz>" >&2
  exit 1
fi

DUMP="$1"
DATABASE_URL="${DATABASE_URL:?DATABASE_URL is required}"

if [[ ! -f "${DUMP}" ]]; then
  echo "Backup file not found: ${DUMP}" >&2
  exit 1
fi

echo "Restoring ${DUMP} into ${DATABASE_URL}"
gunzip -c "${DUMP}" | psql "${DATABASE_URL}" -v ON_ERROR_STOP=1
echo "Restore complete"