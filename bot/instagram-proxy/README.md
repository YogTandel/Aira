# Instagram profile proxy sidecar

Scrapes public Instagram profiles for `/instagram` post alerts.

## Why mirrors fail with 403

`oginstagram` / `imginn` / `imgsed` often block VPS/datacenter IPs (`HTTP 403`).  
When that happens you **must** set a throwaway `INSTAGRAM_SESSION_ID` and route Meta
requests through WARP.

## Start

```bash
cd /opt/aira/bot   # or your bot path

# WARP (Meta egress) + Instagram sidecar
docker compose --profile warp --profile instagram-proxy up -d \
  warp-socks warp-proxy instagram-proxy
```

Bot `.env`:

```env
INSTAGRAM_PROXY_URL=http://instagram-proxy:3930
INSTAGRAM_HTTP_PROXY=http://warp-proxy:9091
SOCIAL_HTTP_PROXY=http://warp-proxy:9091

# Required when mirrors return 403 — cookie from a throwaway Instagram account:
# Browser → instagram.com (logged in) → DevTools → Application → Cookies → sessionid
INSTAGRAM_SESSION_ID=paste-sessionid-here
```

Then recreate:

```bash
docker compose --profile warp --profile instagram-proxy up -d --force-recreate \
  warp-socks warp-proxy instagram-proxy
docker compose up -d --build --force-recreate aira-manager
```

## How it works

1. Try **oginstagram** / **imginn** / **imgsed** (direct, then via WARP)
2. If mirrors fail / are stale → **Meta `web_profile_info`** via WARP (+ session cookie when set)
3. Optional Playwright scrape when `INSTAGRAM_SESSION_ID` is set

## Health

```bash
curl http://127.0.0.1:3930/health
curl http://127.0.0.1:3930/nike

# From inside Docker:
docker compose exec aira-manager wget -qO- http://instagram-proxy:3930/health
docker compose exec aira-manager wget -qO- http://instagram-proxy:3930/nike
```

## Response shape

```json
{
  "username": "nike",
  "displayName": "Nike",
  "avatarUrl": "https://...",
  "latestShortcode": "ABC123",
  "latestIsReel": false,
  "latestCaption": "...",
  "latestThumbUrl": "https://..."
}
```

## Reliability

Third-party mirrors break without notice. Keep `INSTAGRAM_SESSION_ID` set as the reliable
fallback. Increase `SOCIAL_NOTIFY_POLL_MS` (e.g. `600000`) if you hit rate limits.
