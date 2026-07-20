# Instagram profile proxy sidecar

Headless scraper for `/instagram subscribe` post alerts. Returns JSON for `GET /{username}`.

## Start (with WARP)

```bash
cd /opt/aira/bot
docker compose --profile warp --profile instagram-proxy up -d warp-socks warp-proxy instagram-proxy
```

Bot `.env`:

```env
SOCIAL_HTTP_PROXY=http://warp-proxy:9091
INSTAGRAM_PROXY_URL=http://instagram-proxy:3930
# Optional — paste sessionid cookie when Meta shows a login wall:
# INSTAGRAM_SESSION_ID=
```

## Health

From the VPS (after `ports: 127.0.0.1:3930:3930` in compose):

```bash
curl http://127.0.0.1:3930/health
curl http://127.0.0.1:3930/nike
```

Or from inside the Docker network (no host port needed):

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
