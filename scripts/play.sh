#!/usr/bin/env sh
set -e

PORT="${PORT:-3000}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
DIST_DIR="$SCRIPT_DIR/dist"

echo "Starting Volatile Chess on http://localhost:$PORT ..."
if command -v open >/dev/null 2>&1; then
  (sleep 1 && open "http://localhost:$PORT") &
elif command -v xdg-open >/dev/null 2>&1; then
  (sleep 1 && xdg-open "http://localhost:$PORT") &
fi

if command -v python3 >/dev/null 2>&1; then
  exec python3 -m http.server "$PORT" --directory "$DIST_DIR"
elif command -v npx >/dev/null 2>&1; then
  exec npx --yes serve "$DIST_DIR" -l "$PORT"
else
  echo "Please install Python 3 or Node.js (or run: docker compose up --build)."
  exit 1
fi
