import { randomBytes } from 'node:crypto';
import type { Elysia } from 'elysia';

import type { WebhookEnv } from './env';
import { readWebhookEnv } from './env';
import {
  avatarUrl,
  bearerToken,
  botInGuild,
  buildAuthorizeUrl,
  canManageGuild,
  channelTypeLabel,
  corsHeaders,
  exchangeCode,
  fetchDiscordUser,
  fetchGuildChannels,
  fetchGuildRoles,
  fetchUserGuilds,
  guildIconUrl,
  isGuildCategory,
  json,
  readDiscordEnv,
  discordEnvSummary,
  signSession,
  verifySession,
  type DiscordEnv,
} from './discordAuth';

function dashboardReturnBase(env: DiscordEnv, request: Request) {
  const origins = (env.DASHBOARD_ORIGINS || 'https://airahq.vercel.app')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const fromQuery = new URL(request.url).searchParams.get('return_to')?.replace(/\/$/, '');
  if (fromQuery && origins.some((o) => fromQuery === o || fromQuery.startsWith(`${o}/`))) {
    try {
      return new URL(fromQuery).origin;
    } catch {
      return origins[0];
    }
  }
  return origins[0] || 'https://airahq.vercel.app';
}

function encodeState(returnOrigin: string) {
  const nonce = randomBytes(16).toString('hex');
  return Buffer.from(JSON.stringify({ n: nonce, o: returnOrigin }), 'utf8').toString('base64url');
}

function decodeState(state: string | null): { o: string } | null {
  if (!state) return null;
  try {
    return JSON.parse(Buffer.from(state, 'base64url').toString('utf8')) as { o: string };
  } catch {
    return null;
  }
}

export function registerDiscordDashboardRoutes(app: Elysia<any>, webhookEnv: WebhookEnv) {
  const env = readDiscordEnv();
  const botInternal = readWebhookEnv().AIRA_BOT_INTERNAL_URL;
  console.log('[aira-webhooks] Discord OAuth config:', JSON.stringify(discordEnvSummary(env)));

  const preflight = ({ request }: { request: Request }) =>
    new Response(null, { status: 204, headers: corsHeaders(env, request) });

  app
    .options('/auth/discord', preflight)
    .options('/auth/callback', preflight)
    .options('/api/me', preflight)
    .options('/api/guilds', preflight)
    .options('/api/guilds/:guildId', preflight)
    .options('/api/guilds/:guildId/channels', preflight)
    .options('/api/guilds/:guildId/roles', preflight)
    .options('/api/guilds/:guildId/settings', preflight)
    .options('/api/logout', preflight)
    .options('/api/logout', preflight)
    .options('/api/auth/status', preflight)
    .get('/api/auth/status', ({ request }) => {
      // Public: confirms which OAuth app the running container is using (no secrets).
      return json(env, request, {
        ok: true,
        ...discordEnvSummary(env),
      });
    })
    .get('/auth/discord', ({ request }) => {
      console.log('[aira-webhooks] GET /auth/discord');
      try {
        const returnOrigin = dashboardReturnBase(env, request);
        const state = encodeState(returnOrigin);
        const url = buildAuthorizeUrl(env, state);
        return Response.redirect(url, 302);
      } catch (err) {
        console.error('[aira-webhooks] /auth/discord failed:', (err as Error).message);
        return json(env, request, { error: (err as Error).message }, 500);
      }
    })
    .get('/auth/callback', async ({ request }) => {
      const url = new URL(request.url);
      const code = url.searchParams.get('code');
      const stateRaw = url.searchParams.get('state');
      const oauthErr = url.searchParams.get('error');
      console.log(
        `[aira-webhooks] GET /auth/callback code=${code ? 'yes' : 'no'} oauthErr=${oauthErr || 'none'}`,
      );
      const decoded = decodeState(stateRaw);
      const allowed = (env.DASHBOARD_ORIGINS || '')
        .split(',')
        .map((s) => s.trim().replace(/\/$/, ''))
        .filter(Boolean);
      const returnOrigin =
        decoded?.o && allowed.includes(decoded.o)
          ? decoded.o
          : dashboardReturnBase(env, request);

      if (oauthErr || !code) {
        return Response.redirect(
          `${returnOrigin}/dashboard?error=${encodeURIComponent(oauthErr || 'missing_code')}`,
          302,
        );
      }

      try {
        const token = await exchangeCode(env, code);
        const user = await fetchDiscordUser(token.access_token);
        const session = signSession(env, {
          accessToken: token.access_token,
          userId: user.id,
          username: user.username,
          globalName: user.global_name,
          avatar: user.avatar,
        });
        console.log(`[aira-webhooks] OAuth ok user=${user.id}`);
        return Response.redirect(
          `${returnOrigin}/dashboard/auth/callback#token=${encodeURIComponent(session)}`,
          302,
        );
      } catch (e) {
        console.error('[aira-webhooks] OAuth token exchange failed:', (e as Error).message);
        return Response.redirect(
          `${returnOrigin}/dashboard?error=${encodeURIComponent((e as Error).message)}`,
          302,
        );
      }
    })
    .get('/api/me', ({ request }) => {
      const session = verifySession(env, bearerToken(request));
      if (!session) return json(env, request, { error: 'Unauthorized' }, 401);
      return json(env, request, {
        id: session.userId,
        username: session.username,
        globalName: session.globalName,
        avatar: session.avatar,
        avatarUrl: avatarUrl({ id: session.userId, avatar: session.avatar }, 128),
      });
    })
    .post('/api/logout', ({ request }) => json(env, request, { ok: true }))
    .get('/api/guilds', async ({ request }) => {
      const session = verifySession(env, bearerToken(request));
      if (!session) return json(env, request, { error: 'Unauthorized' }, 401);

      try {
        const guilds = await fetchUserGuilds(session.accessToken);
        const manageable = guilds.filter((g) => g.owner || canManageGuild(g.permissions));

        const withBot = await Promise.all(
          manageable.map(async (g) => {
            const botPresent = await botInGuild(env, g.id).catch(() => false);
            return {
              id: g.id,
              name: g.name,
              icon: g.icon,
              iconUrl: guildIconUrl(g, 128),
              owner: g.owner,
              permissions: g.permissions,
              botPresent,
            };
          }),
        );

        withBot.sort((a, b) => {
          if (a.botPresent !== b.botPresent) return a.botPresent ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

        return json(env, request, { guilds: withBot });
      } catch (e) {
        return json(env, request, { error: (e as Error).message }, 502);
      }
    })
    .get('/api/guilds/:guildId/channels', async ({ request, params }) => {
      const session = verifySession(env, bearerToken(request));
      if (!session) return json(env, request, { error: 'Unauthorized' }, 401);

      const guildId = params.guildId;
      if (!/^\d{17,20}$/.test(guildId)) {
        return json(env, request, { error: 'Invalid guild id' }, 400);
      }

      try {
        const guilds = await fetchUserGuilds(session.accessToken);
        const guild = guilds.find((g) => g.id === guildId);
        if (!guild || (!guild.owner && !canManageGuild(guild.permissions))) {
          return json(env, request, { error: 'Missing Manage Server permission' }, 403);
        }

        const botPresent = await botInGuild(env, guildId);
        if (!botPresent) {
          return json(
            env,
            request,
            {
              error: 'Aira is not in this server',
              botPresent: false,
              channels: [],
            },
            404,
          );
        }

        const channels = await fetchGuildChannels(env, guildId);

        // Pass through whatever Discord returns — no hardcoded type whitelist.
        const mapped = channels
          .map((c) => ({
            id: c.id,
            name: c.name,
            type: c.type,
            typeLabel: channelTypeLabel(c.type),
            parentId: c.parent_id,
            position: c.position,
            isCategory: isGuildCategory(c.type),
          }))
          .sort((a, b) => a.position - b.position);

        return json(env, request, {
          guild: {
            id: guild.id,
            name: guild.name,
            iconUrl: guildIconUrl(guild, 128),
            botPresent: true,
          },
          channels: mapped,
        });
      } catch (e) {
        const status = (e as { status?: number }).status || 502;
        return json(env, request, { error: (e as Error).message }, status);
      }
    })
    .get('/api/guilds/:guildId/roles', async ({ request, params }) => {
      const session = verifySession(env, bearerToken(request));
      if (!session) return json(env, request, { error: 'Unauthorized' }, 401);

      const guildId = params.guildId;
      if (!/^\d{17,20}$/.test(guildId)) {
        return json(env, request, { error: 'Invalid guild id' }, 400);
      }

      try {
        const guilds = await fetchUserGuilds(session.accessToken);
        const guild = guilds.find((g) => g.id === guildId);
        if (!guild || (!guild.owner && !canManageGuild(guild.permissions))) {
          return json(env, request, { error: 'Missing Manage Server permission' }, 403);
        }

        const botPresent = await botInGuild(env, guildId);
        if (!botPresent) {
          return json(env, request, { error: 'Aira is not in this server', roles: [] }, 404);
        }

        const roles = await fetchGuildRoles(env, guildId);
        const mapped = roles
          .filter((r) => r.name !== '@everyone' && !r.managed)
          .map((r) => ({ id: r.id, name: r.name, color: r.color, position: r.position, hoist: r.hoist }))
          .sort((a, b) => b.position - a.position);

        return json(env, request, { roles: mapped });
      } catch (e) {
        const status = (e as { status?: number }).status || 502;
        return json(env, request, { error: (e as Error).message }, status);
      }
    })
    .get('/api/guilds/:guildId', async ({ request, params }) => {
      const session = verifySession(env, bearerToken(request));
      if (!session) return json(env, request, { error: 'Unauthorized' }, 401);

      const guildId = params.guildId;
      if (!/^\d{17,20}$/.test(guildId)) {
        return json(env, request, { error: 'Invalid guild id' }, 400);
      }

      if (!botInternal) {
        return json(env, request, { error: 'Bot dashboard API not configured' }, 503);
      }

      try {
        const res = await fetch(`${botInternal}/dashboard/api/guilds/${guildId}`, {
          headers: {
            Authorization: `Bearer ${bearerToken(request)}`,
            Accept: 'application/json',
          },
        });
        const text = await res.text();
        let body: unknown = {};
        try {
          body = text ? JSON.parse(text) : {};
        } catch {
          body = { error: text };
        }
        return json(env, request, body, res.status);
      } catch (e) {
        return json(env, request, { error: (e as Error).message }, 502);
      }
    })
    .put('/api/guilds/:guildId/settings', async ({ request, params }) => {
      const session = verifySession(env, bearerToken(request));
      if (!session) return json(env, request, { error: 'Unauthorized' }, 401);

      const guildId = params.guildId;
      if (!/^\d{17,20}$/.test(guildId)) {
        return json(env, request, { error: 'Invalid guild id' }, 400);
      }

      if (!botInternal) {
        return json(env, request, { error: 'Bot dashboard API not configured' }, 503);
      }

      try {
        const raw = await request.text();
        const res = await fetch(`${botInternal}/dashboard/api/guilds/${guildId}/settings`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${bearerToken(request)}`,
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
          body: raw,
        });
        const text = await res.text();
        let body: unknown = {};
        try {
          body = text ? JSON.parse(text) : {};
        } catch {
          body = { error: text };
        }
        return json(env, request, body, res.status);
      } catch (e) {
        return json(env, request, { error: (e as Error).message }, 502);
      }
    });
}
