#!/usr/bin/env bash
# curl/psql lifecycle: ingest visibility, close at source, re-ingest, assert closed.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DATABASE_URL="${DATABASE_URL:-postgresql://fairlist:fairlist_dev@127.0.0.1:5433/fairlist}"
FIXTURE_BASE="${FIXTURE_SOURCE_BASE:-http://127.0.0.1:8099}"
WEB_BASE="${WEB_BASE:-http://127.0.0.1:3000}"
SLUG="${LIFECYCLE_SLUG:-remote-ca-002}"
JOB_FILE="${ROOT}/fixtures/source/jobs/${SLUG}.json"

echo "== fixture health =="
curl -fsS "${FIXTURE_BASE}/health" | grep -q ok

echo "== worker once =="
(
  cd "${ROOT}/worker"
  export DATABASE_URL FIXTURE_SOURCE_BASE ALLOW_LOCAL_SOURCES=true
  export CRAWLER_USER_AGENT="FairListBot/1.0 (+https://fairlist.example/bot)"
  if [[ -x .venv/bin/python ]]; then
    .venv/bin/python -m fairlist_worker once
  else
  uv run python -m fairlist_worker once 2>/dev/null || python3 -m fairlist_worker once
  fi
)

echo "== active count in DB =="
BEFORE="$(psql "${DATABASE_URL}" -tA -c "SELECT COUNT(*) FROM canonical_vacancies WHERE status='active'")"
echo "active=${BEFORE}"
test "${BEFORE}" -gt 0

TITLE="$(psql "${DATABASE_URL}" -tA -c "SELECT title FROM canonical_vacancies cv JOIN source_listings sl ON sl.canonical_id=cv.id WHERE sl.original_url LIKE '%${SLUG}%' LIMIT 1")"
echo "title=${TITLE}"

if curl -fsS "${WEB_BASE}/api/ready" >/dev/null 2>&1; then
  echo "== search via web (optional) =="
  curl -fsS "${WEB_BASE}/search?q=$(python3 -c "import urllib.parse; print(urllib.parse.quote('${TITLE}'))")" | grep -q "${TITLE}" || true
fi

echo "== close fixture JSON =="
python3 - <<PY
import json
from pathlib import Path
p = Path("${JOB_FILE}")
data = json.loads(p.read_text())
data["status"] = "closed"
p.write_text(json.dumps(data, indent=2) + "\n")
PY

echo "== worker once after close =="
(
  cd "${ROOT}/worker"
  export DATABASE_URL FIXTURE_SOURCE_BASE ALLOW_LOCAL_SOURCES=true
  if [[ -x .venv/bin/python ]]; then
    .venv/bin/python -m fairlist_worker once
  else
    python3 -m fairlist_worker once
  fi
)

CLOSED="$(psql "${DATABASE_URL}" -tA -c "SELECT cv.status::text FROM canonical_vacancies cv JOIN source_listings sl ON sl.canonical_id=cv.id WHERE sl.original_url LIKE '%${SLUG}%' LIMIT 1")"
echo "status=${CLOSED}"
test "${CLOSED}" = "closed"

echo "== restore fixture =="
python3 - <<PY
import json
from pathlib import Path
p = Path("${JOB_FILE}")
data = json.loads(p.read_text())
data["status"] = "active"
p.write_text(json.dumps(data, indent=2) + "\n")
PY

(
  cd "${ROOT}/worker"
  export DATABASE_URL FIXTURE_SOURCE_BASE ALLOW_LOCAL_SOURCES=true
  if [[ -x .venv/bin/python ]]; then
    .venv/bin/python -m fairlist_worker once
  else
    python3 -m fairlist_worker once
  fi
)

echo "lifecycle.sh OK"