#!/usr/bin/env bash
# Start full stack and verify Lavalink is running.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Starting Aira stack (redis, lavalink, bot, dozzle)..."
docker compose up -d --build redis lavalink aira-bot dozzle

echo ""
echo "==> Container status:"
docker compose ps -a

if ! docker compose ps --status running --services lavalink 2>/dev/null | grep -q lavalink; then
  echo ""
  echo "ERROR: aira-lavalink is not running. Last logs:"
  docker compose logs lavalink --tail 80
  exit 1
fi

echo ""
echo "OK — Lavalink is running. Follow logs: docker compose logs -f lavalink"
