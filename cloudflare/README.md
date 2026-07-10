# Aira Stream Webhooks (local Bun + Elysia)

Receives **Twitch EventSub** and **Kick** webhooks on the same VPS as the Aira bot.

## Docker (recommended)

From `bot/`:

```bash
docker compose up -d --build
```

Starts **aira-webhooks** on port `8787` and forwards events to **aira-manager** at `:3920/social/stream-events`.

### Bot `.env`

```env
AIRA_WEBHOOK_BASE_URL=http://aira-webhooks:8787
WEBHOOK_PORT=8787
BOT_WEBHOOK_PORT=3920
```

`aira-webhooks` is the docker service name — no public IP needed in `.env`.

### Twitch / Kick registration

Use your **VPS public IP** when registering callbacks (external services cannot reach docker hostnames):

| Platform | URL |
|----------|-----|
| Twitch | `http://YOUR_VPS_IP:8787/twitch-eventsub` |
| Kick | `http://YOUR_VPS_IP:8787/kick-eventsub` |

Open port **8787** on the firewall.

## Dev without Docker

```bash
# Terminal 1 — bot (manager)
cd bot && bun run start

# Terminal 2 — webhook server
cd cloudflare
cp .env.example .env   # edit if needed
bun install
bun run start
```

Health: `curl http://127.0.0.1:8787/`

## Note

Twitch/Kick/YouTube alerts still use **polling** in the bot. Webhook forwarding is wired but full EventSub → Discord processing is still TODO.
