#!/usr/bin/env bash
# Regenerates the README images from the running app. Rerun it after the palette
# or the interface changes. Needs Chromium or Chrome on PATH, or CHROME=/path.
# The build fetches Google Fonts, so it needs network access.
set -euo pipefail
cd "$(dirname "$0")/.."

# A free port, so the capture can never read some other server.
APP_PORT="${README_IMAGES_PORT:-$(node -e 'const s=require("net").createServer().listen(0,()=>{console.log(s.address().port);s.close()})')}"
npm run build
npx next start -p "$APP_PORT" &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true' EXIT

for _ in $(seq 1 30); do
  kill -0 "$SERVER" 2>/dev/null || { echo "next start exited" >&2; exit 1; }
  curl -sf "http://localhost:$APP_PORT/" >/dev/null && break
  sleep 1
done
curl -sf "http://localhost:$APP_PORT/" >/dev/null

mkdir -p docs/images
for pair in "1280,360 banner" "1440,900 desktop" "390,844 mobile"; do
  set -- $pair
  "${CHROME:-chromium}" --headless --no-sandbox --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=2 --window-size="$1" \
    --screenshot="docs/images/$2.png" "http://localhost:$APP_PORT/palette"
done
