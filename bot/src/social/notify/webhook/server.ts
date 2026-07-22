import type { Client } from 'discord.js';
import { Elysia } from 'elysia';

import { isManagerBot } from '@/config/botRole';
import { registerDashboardRoutes } from '@/dashboard/routes';
import { handleSpotifyOAuthCallback } from '@/music/spotify/callback';
import { handleLastFmOAuthCallback } from '@/music/lastfm/callback';
import { getTranscriptDir, readTranscriptHtml } from '@/ticket/transcriptStore';
import { logger } from '@/utils/logger';

let stopWebhook: (() => void) | null = null;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, ngrok-skip-browser-warning',
};

export function startBotWebhookServer(client: Client) {
  const port = Number(process.env.BOT_WEBHOOK_PORT) || 3920;

  if (stopWebhook) return;

  const app = new Elysia()
    .options('/transcripts/:id', ({ set }) => {
      Object.assign(set.headers, CORS);
      set.status = 204;
      return null;
    })
    .get('/health', () => ({ ok: true, service: 'aira-bot-webhooks' }))
    .get('/spotify/callback', ({ request }) => handleSpotifyOAuthCallback(request, client))
    .get('/lastfm/callback', ({ request }) => handleLastFmOAuthCallback(request, client))
    .get('/transcripts/:id', async ({ params, set }) => {
      const html = await readTranscriptHtml(params.id);
      if (!html) {
        set.status = 404;
        Object.assign(set.headers, CORS);
        set.headers['Content-Type'] = 'text/plain; charset=utf-8';
        return 'Transcript not found';
      }

      Object.assign(set.headers, CORS);
      set.headers['Content-Type'] = 'text/html; charset=utf-8';
      set.headers['Cache-Control'] = 'public, max-age=60';
      return html.toString('utf8');
    })
    .post('/social/stream-events', async ({ body }) => {
      logger.info(`[StreamWebhook] Event received: ${JSON.stringify(body).slice(0, 500)}`);
      return { ok: true, processed: false };
    });

  if (isManagerBot()) {
    registerDashboardRoutes(app as Elysia<any, any, any, any, any>, client);
  }

  app.listen({
      port,
      hostname: '0.0.0.0',
    });

  stopWebhook = () => app.stop();

  logger.info(
    `[StreamWebhook] Bot receiver on http://0.0.0.0:${port}/social/stream-events`,
  );
  logger.info(`[SpotifyOAuth] Callback on http://0.0.0.0:${port}/spotify/callback`);
  logger.info(`[LastFmOAuth] Callback on http://0.0.0.0:${port}/lastfm/callback`);
  logger.info(
    `[Ticket] Local transcripts dir=${getTranscriptDir()} GET /transcripts/:id`,
  );
  if (isManagerBot()) {
    logger.info('[Dashboard] API at GET/PUT /dashboard/api/guilds/:guildId');
  }
}

export function stopBotWebhookServer() {
  stopWebhook?.();
  stopWebhook = null;
}
