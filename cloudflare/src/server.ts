/**
 * Local webhook server (Bun + Elysia) for the same VPS as the Aira bot.
 *
 *   bun run start
 *   # or via Docker: aira-webhooks service in bot/docker-compose.yml
 *
 * Register Twitch/Kick callbacks with your VPS public IP:
 *   http://YOUR_VPS_IP:8787/twitch-eventsub
 *   http://YOUR_VPS_IP:8787/kick-eventsub
 */

import 'dotenv/config';
import { Elysia } from 'elysia';

import { readWebhookEnv } from './env';
import { handleKickEventSub, handleTwitchEventSub, healthResponse } from './handlers';

const port = Number(process.env.PORT || process.env.WEBHOOK_PORT || 8787);
const env = readWebhookEnv();

const app = new Elysia()
  .get('/', () => healthResponse('local'))
  .post('/twitch-eventsub', async ({ request }) =>
    handleTwitchEventSub(request, env),
  )
  .post('/kick-eventsub', async ({ request }) => handleKickEventSub(request, env))
  .listen(port);

console.log(
  `[aira-webhooks] listening on http://0.0.0.0:${port} → bot ${env.AIRA_BOT_WEBHOOK_URL ?? '(not set)'}`,
);

export default app;
