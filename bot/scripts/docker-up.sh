#!/usr/bin/env bash
# Start full stack and verify Lavalink is running.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Starting Aira stack..."
docker compose up -d redis dozzle
echo "==> Recreating Lavalink (plugin volume permission fix)..."
docker compose up -d --force-recreate lavalink
docker compose up -d --build aira-bot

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
