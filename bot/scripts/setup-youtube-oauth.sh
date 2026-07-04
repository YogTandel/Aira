#!/usr/bin/env bash
# One-time YouTube OAuth for Lavalink (use a burner Google account).
#
#   cd bot
#   chmod +x scripts/setup-youtube-oauth.sh
#   ./scripts/setup-youtube-oauth.sh
#
# 1. Lavalink logs print an OAuth URL — open it and sign in.
# 2. Copy the refresh token from the logs into bot/.env:
#      YOUTUBE_OAUTH_REFRESH_TOKEN=...
# 3. Restart: docker compose up -d --build lavalink aira-bot

set -euo pipefail
cd "$(dirname "$0")/.."

if [[ -f .env ]] && grep -q '^YOUTUBE_OAUTH_REFRESH_TOKEN=.\+' .env 2>/dev/null; then
  echo "YOUTUBE_OAUTH_REFRESH_TOKEN is already set in .env"
  echo "Restart Lavalink if you just added it: docker compose restart lavalink"
  exit 0
fi

echo "Stopping bot so Lavalink can run OAuth in the foreground..."
docker compose stop aira-bot 2>/dev/null || true

echo ""
echo "Starting Lavalink — watch for 'OAuth' / 'refresh token' in the output below."
echo "Open the URL in your browser, sign in, then copy the refresh token into .env"
echo "Press Ctrl+C when done, then: docker compose up -d --force-recreate lavalink aira-bot"
echo ""

docker compose up --force-recreate lavalink
