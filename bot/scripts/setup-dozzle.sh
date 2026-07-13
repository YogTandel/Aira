#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if [[ -f .env ]]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
fi

USERNAME="${DOZZLE_USERNAME:-admin}"
PASSWORD="${DOZZLE_PASSWORD:-}"

if [[ -z "$PASSWORD" ]]; then
  echo "Set DOZZLE_USERNAME and DOZZLE_PASSWORD in bot/.env first." >&2
  exit 1
fi

mkdir -p dozzle/data

docker run --rm amir20/dozzle:v10.6.9 generate "$USERNAME" --password "$PASSWORD" --name "Admin" \
  > dozzle/data/users.yml

echo "Dozzle login ready: user=$USERNAME (dozzle/data/users.yml)"
