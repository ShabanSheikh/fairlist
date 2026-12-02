#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -f .next/standalone/apps/web/server.js ]]; then
  cp -r public .next/standalone/apps/web/ 2>/dev/null || true
  mkdir -p .next/standalone/apps/web/.next
  cp -r .next/static .next/standalone/apps/web/.next/ 2>/dev/null || true
  exec node .next/standalone/apps/web/server.js
fi
exec npm run start