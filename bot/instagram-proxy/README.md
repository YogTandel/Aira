# Instagram profile proxy sidecar

Sessionless public-profile scraper for `/instagram subscribe` post alerts.  
Uses **imginn.com / imgsed.com** mirrors — no Meta login or session cookie required.

## Start

```bash
cd /opt/aira/bot
docker compose --profile instagram-proxy up -d instagram-proxy
```

Bot `.env`:

```env
INSTAGRAM_PROXY_URL=http://instagram-proxy:3930
```

Optional WARP (general egress, not required for imginn):

```bash
docker compose --profile warp --profile instagram-proxy up -d warp-socks warp-proxy instagram-proxy
```

## How it works

1. **imginn.com** → **imgsed.com** (mirror fallback) — sessionless HTML parse
2. Optional Meta fallback only if `INSTAGRAM_SESSION_ID` is set (throwaway account, ban risk)

No session cookie needed for normal operation — suitable for a public bot.

## Health

```bash
curl http://127.0.0.1:3930/health
curl http://127.0.0.1:3930/nike
```

Or from inside Docker:

```bash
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

Imginn mirrors are third-party and can break without notice. The bot also tries imginn directly if the sidecar is down. Increase `SOCIAL_NOTIFY_POLL_MS` (e.g. 600000) to reduce load.
