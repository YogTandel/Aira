import type { Client } from 'discord.js';
import { Elysia } from 'elysia';

import { handleSpotifyOAuthCallback } from '@/music/spotify/callback';
import { logger } from '@/utils/logger';

let stopWebhook: (() => void) | null = null;

export function startBotWebhookServer(client: Client) {
  const port = Number(process.env.BOT_WEBHOOK_PORT) || 3920;

  if (stopWebhook) return;

  const app = new Elysia()
    .get('/health', () => ({ ok: true, service: 'aira-bot-webhooks' }))
    .get('/spotify/callback', ({ request }) => handleSpotifyOAuthCallback(request, client))
    .post('/social/stream-events', async ({ body }) => {
      logger.info(`[StreamWebhook] Event received: ${JSON.stringify(body).slice(0, 500)}`);
      return { ok: true, processed: false };
    })
    .listen({
      port,
      hostname: '0.0.0.0',
    });

  stopWebhook = () => app.stop();

  logger.info(
    `[StreamWebhook] Bot receiver on http://0.0.0.0:${port}/social/stream-events`,
  );
  logger.info(`[SpotifyOAuth] Callback on http://0.0.0.0:${port}/spotify/callback`);
}

export function stopBotWebhookServer() {
  stopWebhook?.();
  stopWebhook = null;
}
