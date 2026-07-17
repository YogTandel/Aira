import type { Client } from 'discord.js';
import type { Elysia } from 'elysia';

import { buildGuildDashboardPayload } from '@/dashboard/payload';
import { saveGuildDashboardSettings } from '@/dashboard/save';
import {
  assertGuildAccess,
  bearerToken,
  verifyDashboardSession,
} from '@/dashboard/auth';
import { logger } from '@/utils/logger';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, ngrok-skip-browser-warning',
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS,
      'Content-Type': 'application/json',
    },
  });
}

async function readJson(request: Request) {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function registerDashboardRoutes(app: Elysia<any, any, any, any, any>, client: Client) {
  const preflight = () => new Response(null, { status: 204, headers: CORS });

  app
    .options('/dashboard/api/guilds/:guildId', () => preflight())
    .options('/dashboard/api/guilds/:guildId/settings', () => preflight())
    .get('/dashboard/api/guilds/:guildId', async ({ request, params }) => {
      const session = verifyDashboardSession(bearerToken(request.headers.get('Authorization')));
      if (!session) return json({ error: 'Unauthorized' }, 401);

      const guildId = params.guildId;
      if (!/^\d{17,20}$/.test(guildId)) return json({ error: 'Invalid guild id' }, 400);

      try {
        await assertGuildAccess(session, guildId);
        const payload = await buildGuildDashboardPayload(client, guildId);
        return json(payload);
      } catch (err: any) {
        logger.error('[Dashboard] GET guild failed:', err);
        return json({ error: err?.message || 'Failed to load guild' }, err?.status || 500);
      }
    })
    .put('/dashboard/api/guilds/:guildId/settings', async ({ request, params }) => {
      const session = verifyDashboardSession(bearerToken(request.headers.get('Authorization')));
      if (!session) return json({ error: 'Unauthorized' }, 401);

      const guildId = params.guildId;
      if (!/^\d{17,20}$/.test(guildId)) return json({ error: 'Invalid guild id' }, 400);

      const body = await readJson(request);
      if (!body) return json({ error: 'Invalid JSON body' }, 400);

      try {
        await assertGuildAccess(session, guildId);
        await saveGuildDashboardSettings(guildId, body as any);
        const payload = await buildGuildDashboardPayload(client, guildId);
        return json({ ok: true, ...payload });
      } catch (err: any) {
        logger.error('[Dashboard] PUT settings failed:', err);
        return json({ error: err?.message || 'Failed to save settings' }, err?.status || 500);
      }
    });

  logger.info('[Dashboard] Guild settings API registered on bot webhook server');
}
