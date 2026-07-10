/**
 * Local webhook server (Bun + Elysia) for the same VPS as the Aira bot.
 *
 *   bun run start
 *   # or via Docker: aira-webhooks service in bot/docker-compose.yml
 *
 * Register Twitch/Kick callbacks with your VPS public IP:
 *   http://YOUR_VPS_IP:8787/twitch-eventsub
 *   http://YOUR_VPS_IP:8787/kick-eventsub
 *
 * Spotify OAuth (HTTPS tunnel recommended):
 *   https://YOUR_TUNNEL/spotify/callback  → proxies to bot /spotify/callback
 */

import 'dotenv/config';
import { Elysia } from 'elysia';

import { readWebhookEnv } from './env';
import { handleKickEventSub, handleTwitchEventSub, healthResponse } from './handlers';

const port = Number(process.env.PORT || process.env.WEBHOOK_PORT || 8787);
const env = readWebhookEnv();

async function proxySpotifyCallback(request: Request): Promise<Response> {
  const botBase = env.AIRA_BOT_INTERNAL_URL || 'http://aira-manager:3920';
  const incoming = new URL(request.url);
  const target = `${botBase.replace(/\/$/, '')}/spotify/callback${incoming.search}`;

  try {
    const upstream = await fetch(target, {
      method: 'GET',
      headers: { Accept: 'text/html' },
      redirect: 'manual',
    });
    const body = await upstream.arrayBuffer();
    return new Response(body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('Content-Type') || 'text/html; charset=utf-8',
      },
    });
  } catch (err) {
    return new Response(
      `Spotify callback proxy failed: ${(err as Error).message}`,
      { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
    );
  }
}

const app = new Elysia()
  .get('/', () => healthResponse('local'))
  .get('/spotify/callback', ({ request }) => proxySpotifyCallback(request))
  .post('/twitch-eventsub', async ({ request }) =>
    handleTwitchEventSub(request, env),
  )
  .post('/kick-eventsub', async ({ request }) => handleKickEventSub(request, env))
  .listen(port);

console.log(
  `[aira-webhooks] listening on http://0.0.0.0:${port} → bot ${env.AIRA_BOT_WEBHOOK_URL ?? '(not set)'}`,
);
console.log(
  `[aira-webhooks] Spotify OAuth proxy → ${(env.AIRA_BOT_INTERNAL_URL || 'http://aira-manager:3920').replace(/\/$/, '')}/spotify/callback`,
);

export default app;
