/**
 * Local webhook server (Bun + Elysia) for the same VPS as the Aira bot.
 *
 *   bun run start
 *   # or via Docker: aira-webhooks service in bot/docker-compose.yml
 *
 * Spotify / transcripts / Discord dashboard OAuth (HTTPS tunnel):
 *   https://YOUR_TUNNEL/spotify/callback
 *   https://YOUR_TUNNEL/transcripts/:id
 *   https://YOUR_TUNNEL/auth/discord
 */

import 'dotenv/config';
import { Elysia } from 'elysia';

import { readWebhookEnv } from './env';
import { handleKickEventSub, handleTwitchEventSub, healthResponse } from './handlers';
import { registerDiscordDashboardRoutes } from './discordRoutes';

const port = Number(process.env.PORT || process.env.WEBHOOK_PORT || 8787);
const env = readWebhookEnv();

function botInternalBase() {
  return (env.AIRA_BOT_INTERNAL_URL || 'http://aira-manager:3920').replace(/\/$/, '');
}

async function proxySpotifyCallback(request: Request): Promise<Response> {
  const incoming = new URL(request.url);
  const target = `${botInternalBase()}/spotify/callback${incoming.search}`;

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

const TRANSCRIPT_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
};

async function proxyTranscript(id: string): Promise<Response> {
  const target = `${botInternalBase()}/transcripts/${encodeURIComponent(id)}`;

  try {
    const upstream = await fetch(target, {
      method: 'GET',
      headers: { Accept: 'text/html' },
    });
    const body = await upstream.arrayBuffer();
    return new Response(body, {
      status: upstream.status,
      headers: {
        ...TRANSCRIPT_CORS,
        'Content-Type':
          upstream.headers.get('Content-Type') ||
          (upstream.ok ? 'text/html; charset=utf-8' : 'text/plain; charset=utf-8'),
        'Cache-Control': upstream.headers.get('Cache-Control') || 'public, max-age=60',
      },
    });
  } catch (err) {
    return new Response(
      `Transcript proxy failed: ${(err as Error).message}`,
      {
        status: 502,
        headers: { ...TRANSCRIPT_CORS, 'Content-Type': 'text/plain; charset=utf-8' },
      },
    );
  }
}

const app = new Elysia()
  .get('/', () => healthResponse('local'))
  .get('/spotify/callback', ({ request }) => proxySpotifyCallback(request))
  .options('/transcripts/:id', () =>
    new Response(null, { status: 204, headers: TRANSCRIPT_CORS }),
  )
  .get('/transcripts/:id', ({ params }) => proxyTranscript(params.id))
  .post('/twitch-eventsub', async ({ request }) =>
    handleTwitchEventSub(request, env),
  )
  .post('/kick-eventsub', async ({ request }) => handleKickEventSub(request, env));

registerDiscordDashboardRoutes(app as any, env);

app.listen(port);

console.log(
  `[aira-webhooks] listening on http://0.0.0.0:${port} → bot ${env.AIRA_BOT_WEBHOOK_URL ?? '(not set)'}`,
);
console.log(
  `[aira-webhooks] Spotify OAuth proxy → ${botInternalBase()}/spotify/callback`,
);
console.log(`[aira-webhooks] Transcript proxy → ${botInternalBase()}/transcripts/:id`);
console.log(`[aira-webhooks] Dashboard Discord OAuth → /auth/discord`);

export default app;
