# Aira Stream Webhooks (Cloudflare Workers)

Placeholder worker for **future** Twitch EventSub and Kick webhook delivery.

## Current setup

Twitch and Kick live alerts run inside the **Aira bot** via polling (`SOCIAL_NOTIFY_POLL_MS`). No domain or this worker is required today.

## When you have a domain

1. Install and deploy:
   ```bash
   cd cloudflare
   bun install
   bun run deploy
   ```
2. Note the `*.workers.dev` URL (or attach a custom route in `wrangler.toml`).
3. Register webhooks with Twitch/Kick pointing at:
   - `https://YOUR_URL/twitch-eventsub`
   - `https://YOUR_URL/kick-eventsub`
4. Set secrets:
   ```bash
   bunx wrangler secret put TWITCH_EVENT_SECRET
   bunx wrangler secret put KICK_WEBHOOK_SECRET
   ```
5. Implement forwarding in `src/index.ts` to your bot’s HTTP endpoint.

## Reference

Based on [DinkDonk Bot](https://github.com/svglol/dinkdonkbot) EventSub architecture — adapted for Aira’s unified `social_notify_subscriptions` table.

## Local dev

```bash
cd cloudflare
bun install
bun run dev
```
