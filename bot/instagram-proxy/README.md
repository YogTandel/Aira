# Instagram profile proxy sidecar

Sessionless scraper for `/instagram` post alerts.  
**Does not use Instagram login cookies by default** — Meta often suspends accounts used that way.

## Start

```bash
cd /opt/aira/bot

docker compose --profile warp --profile instagram-proxy up -d \
  warp-socks warp-proxy instagram-proxy
```

Bot `.env`:

```env
INSTAGRAM_PROXY_URL=http://instagram-proxy:3930
INSTAGRAM_HTTP_PROXY=http://warp-proxy:9091
SOCIAL_HTTP_PROXY=http://warp-proxy:9091
INSTAGRAM_ALLOW_SESSION=false
```

## How it works

1. Try sessionless mirrors: **oginstagram**, **imginn**, **imgsed**, **pixwox**, **anonigs** (direct, then WARP)
2. If mirrors fail → anonymous Meta `web_profile_info` via WARP (**no cookie**)
3. `INSTAGRAM_SESSION_ID` is ignored unless you set `INSTAGRAM_ALLOW_SESSION=true` (not recommended — ban risk)

## Why you may still see 403

Third-party mirrors often block VPS/datacenter IPs. Without a session cookie (by design), Instagram alerts can stay down until a mirror unblocks or works through WARP. That is safer than burning accounts.

## Health

```bash
curl http://127.0.0.1:3930/health
curl http://127.0.0.1:3930/nike
```
