import { createHmac, timingSafeEqual } from 'node:crypto';

export type DiscordEnv = {
  DISCORD_CLIENT_ID?: string;
  DISCORD_CLIENT_SECRET?: string;
  /** Bot token — used to list channels and detect bot membership. */
  DISCORD_BOT_TOKEN?: string;
  /** Must match Discord Developer Portal redirect. */
  DISCORD_REDIRECT_URI?: string;
  /** Allowed frontend origins (comma-separated). */
  DASHBOARD_ORIGINS?: string;
  SESSION_SECRET?: string;
};

/** Strip quotes / CR that break Discord's client_secret check. */
function cleanEnv(value?: string | null) {
  if (!value) return undefined;
  let s = value.trim().replace(/^\uFEFF/, '');
  if (
    (s.startsWith('"') && s.endsWith('"')) ||
    (s.startsWith("'") && s.endsWith("'"))
  ) {
    s = s.slice(1, -1).trim();
  }
  return s || undefined;
}

export function readDiscordEnv(): DiscordEnv {
  const oauthClientId = cleanEnv(process.env.DISCORD_CLIENT_ID);
  const botClientId = cleanEnv(process.env.CLIENT_ID);
  const oauthSecret = cleanEnv(process.env.DISCORD_CLIENT_SECRET);

  // Do NOT fall back to CLIENT_ID for OAuth — prod bot id ≠ dashboard/test OAuth app.
  if (oauthSecret && !oauthClientId) {
    console.warn(
      '[aira-webhooks] DISCORD_CLIENT_SECRET is set but DISCORD_CLIENT_ID is missing. ' +
        'OAuth will fail with invalid_client if CLIENT_ID is a different Discord application. ' +
        'Set DISCORD_CLIENT_ID to the same app as the secret (e.g. your test/dashboard app).',
    );
  }

  if (oauthClientId && botClientId && oauthClientId !== botClientId) {
    console.log(
      `[aira-webhooks] OAuth app ${oauthClientId} is separate from bot CLIENT_ID ${botClientId} (OK)`,
    );
  }

  const secret = oauthSecret || cleanEnv(process.env.CLIENT_SECRET);
  if (secret && (secret.includes('.') || secret.length > 48)) {
    console.error(
      `[aira-webhooks] DISCORD_CLIENT_SECRET looks like a bot token or wrong value ` +
        `(len=${secret.length}). Portal path: Application → OAuth2 → Client Information → Client Secret (Reset). ` +
        `Do NOT paste Bot → Token.`,
    );
  }

  return {
    DISCORD_CLIENT_ID: oauthClientId || undefined,
    DISCORD_CLIENT_SECRET: oauthSecret || cleanEnv(process.env.CLIENT_SECRET),
    // Bot token stays the real VPS bot (for guild/channel checks), not the OAuth app.
    DISCORD_BOT_TOKEN:
      cleanEnv(process.env.DISCORD_BOT_TOKEN) || cleanEnv(process.env.TOKEN),
    DISCORD_REDIRECT_URI: cleanEnv(process.env.DISCORD_REDIRECT_URI),
    DASHBOARD_ORIGINS:
      cleanEnv(process.env.DASHBOARD_ORIGINS) ||
      'https://airahq.vercel.app,http://localhost:5173',
    SESSION_SECRET:
      cleanEnv(process.env.SESSION_SECRET) ||
      cleanEnv(process.env.SPOTIFY_OAUTH_STATE_SECRET),
  };
}

/** Safe startup summary (never prints the secret). */
export function discordEnvSummary(env: DiscordEnv) {
  const secret = env.DISCORD_CLIENT_SECRET;
  const botClientId = cleanEnv(process.env.CLIENT_ID);
  return {
    build: 'oauth-v2-separate-app',
    oauthClientId: env.DISCORD_CLIENT_ID || '(missing — set DISCORD_CLIENT_ID)',
    botClientId: botClientId || '(missing)',
    oauthUsesBotClientIdFallback: false,
    clientSecret: secret ? `set (len=${secret.length})` : '(missing)',
    redirectUri: env.DISCORD_REDIRECT_URI || '(missing)',
    sessionSecret: env.SESSION_SECRET ? 'set' : '(missing)',
    botToken: env.DISCORD_BOT_TOKEN ? 'set' : '(missing)',
    dashboardOrigins: env.DASHBOARD_ORIGINS || '(default)',
  };
}

export function allowedOrigins(env: DiscordEnv) {
  return (env.DASHBOARD_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

export function corsHeaders(env: DiscordEnv, request: Request) {
  const origin = request.headers.get('Origin') || '';
  const allowed = allowedOrigins(env);
  const match = allowed.includes(origin) ? origin : allowed[0] || '*';
  return {
    'Access-Control-Allow-Origin': match,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, ngrok-skip-browser-warning',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function json(
  env: DiscordEnv,
  request: Request,
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(env, request),
      ...extraHeaders,
    },
  });
}

const ADMIN = 0x8n;
const MANAGE_GUILD = 0x20n;

export function canManageGuild(permissions: string | number | bigint) {
  try {
    const p = BigInt(permissions);
    return (p & ADMIN) === ADMIN || (p & MANAGE_GUILD) === MANAGE_GUILD;
  } catch {
    return false;
  }
}

export type SessionPayload = {
  accessToken: string;
  userId: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  exp: number;
};

function b64url(data: Buffer | string) {
  return Buffer.from(data)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromB64url(data: string) {
  const pad = data.length % 4 === 0 ? '' : '='.repeat(4 - (data.length % 4));
  return Buffer.from(data.replace(/-/g, '+').replace(/_/g, '/') + pad, 'base64');
}

export function signSession(env: DiscordEnv, payload: Omit<SessionPayload, 'exp'>, ttlSec = 60 * 60 * 24 * 7) {
  if (!env.SESSION_SECRET) throw new Error('SESSION_SECRET is not set');
  const full: SessionPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSec };
  const body = b64url(JSON.stringify(full));
  const sig = createHmac('sha256', env.SESSION_SECRET).update(body).digest();
  return `${body}.${b64url(sig)}`;
}

export function verifySession(env: DiscordEnv, token: string | null | undefined): SessionPayload | null {
  if (!token || !env.SESSION_SECRET) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = createHmac('sha256', env.SESSION_SECRET).update(body).digest();
  const got = fromB64url(sig);
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null;
  try {
    const payload = JSON.parse(fromB64url(body).toString('utf8')) as SessionPayload;
    if (!payload.accessToken || !payload.userId || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function bearerToken(request: Request) {
  const h = request.headers.get('Authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

export type DiscordUser = {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
};

export type DiscordGuild = {
  id: string;
  name: string;
  icon: string | null;
  owner: boolean;
  permissions: string;
};

export type DiscordChannel = {
  id: string;
  name: string;
  type: number;
  parent_id: string | null;
  position: number;
};

export type DiscordRole = {
  id: string;
  name: string;
  color: number;
  position: number;
  managed: boolean;
  hoist: boolean;
};

export async function exchangeCode(
  env: DiscordEnv,
  code: string,
): Promise<{ access_token: string; token_type: string; scope: string }> {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET || !env.DISCORD_REDIRECT_URI) {
    throw new Error(
      'Discord OAuth incomplete: need DISCORD_CLIENT_ID + DISCORD_CLIENT_SECRET + DISCORD_REDIRECT_URI (same OAuth app)',
    );
  }

  const secret = env.DISCORD_CLIENT_SECRET;
  // Bot tokens look like aaa.bbb.ccc and are ~59–72 chars. OAuth client secrets are usually ~32.
  if (secret.includes('.') || secret.length > 48) {
    throw new Error(
      `DISCORD_CLIENT_SECRET looks wrong (len=${secret.length}${secret.includes('.') ? ', contains dots' : ''}). ` +
        'Use OAuth2 → Client Secret from the Developer Portal — NOT the bot token. Reset the secret and paste the new value.',
    );
  }

  const basic = Buffer.from(
    `${env.DISCORD_CLIENT_ID}:${env.DISCORD_CLIENT_SECRET}`,
    'utf8',
  ).toString('base64');

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: env.DISCORD_REDIRECT_URI,
  });

  const res = await fetch('https://discord.com/api/v10/oauth2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${basic}`,
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    let hint = text.slice(0, 200);
    try {
      const parsed = JSON.parse(text) as { error?: string };
      if (parsed.error === 'invalid_client') {
        hint =
          `invalid_client — client_id=${env.DISCORD_CLIENT_ID} secret_len=${env.DISCORD_CLIENT_SECRET.length}. ` +
          'Secret must belong to THAT same application in the Discord Developer Portal.';
      } else if (parsed.error === 'invalid_grant') {
        hint =
          'invalid_grant — code expired/reused, or DISCORD_REDIRECT_URI does not exactly match the portal redirect';
      }
    } catch {
      // keep raw snippet
    }
    throw new Error(`Token exchange failed (${res.status}): ${hint}`);
  }
  return res.json() as Promise<{ access_token: string; token_type: string; scope: string }>;
}

export async function fetchDiscordUser(accessToken: string): Promise<DiscordUser> {
  const res = await fetch('https://discord.com/api/v10/users/@me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Failed to fetch user (${res.status})`);
  return res.json() as Promise<DiscordUser>;
}

export async function fetchUserGuilds(accessToken: string): Promise<DiscordGuild[]> {
  const res = await fetch('https://discord.com/api/v10/users/@me/guilds', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Failed to fetch guilds (${res.status})`);
  return res.json() as Promise<DiscordGuild[]>;
}

export async function botInGuild(env: DiscordEnv, guildId: string): Promise<boolean> {
  if (!env.DISCORD_BOT_TOKEN) return false;
  const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}?with_counts=false`, {
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
  });
  return res.ok;
}

export async function fetchGuildChannels(
  env: DiscordEnv,
  guildId: string,
): Promise<DiscordChannel[]> {
  if (!env.DISCORD_BOT_TOKEN) throw new Error('Bot token not configured');
  const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
  });
  if (res.status === 403 || res.status === 404) {
    throw Object.assign(new Error('Bot is not in this server'), { status: 404 });
  }
  if (!res.ok) throw new Error(`Failed to fetch channels (${res.status})`);
  return res.json() as Promise<DiscordChannel[]>;
}

export async function fetchGuildRoles(env: DiscordEnv, guildId: string): Promise<DiscordRole[]> {
  if (!env.DISCORD_BOT_TOKEN) throw new Error('Bot token not configured');
  const res = await fetch(`https://discord.com/api/v10/guilds/${guildId}/roles`, {
    headers: { Authorization: `Bot ${env.DISCORD_BOT_TOKEN}` },
  });
  if (res.status === 403 || res.status === 404) {
    throw Object.assign(new Error('Bot is not in this server'), { status: 404 });
  }
  if (!res.ok) throw new Error(`Failed to fetch roles (${res.status})`);
  return res.json() as Promise<DiscordRole[]>;
}

export function buildAuthorizeUrl(env: DiscordEnv, state: string) {
  if (!env.DISCORD_CLIENT_ID || !env.DISCORD_REDIRECT_URI) {
    throw new Error(
      'Discord OAuth incomplete: set DISCORD_CLIENT_ID and DISCORD_REDIRECT_URI (OAuth app, not bot CLIENT_ID)',
    );
  }
  const url = new URL('https://discord.com/api/oauth2/authorize');
  url.searchParams.set('client_id', env.DISCORD_CLIENT_ID);
  url.searchParams.set('redirect_uri', env.DISCORD_REDIRECT_URI);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('scope', 'identify guilds');
  url.searchParams.set('state', state);
  return url.toString();
}

export function avatarUrl(user: { id: string; avatar: string | null }, size = 64) {
  if (user.avatar) {
    return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=${size}`;
  }
  const idx = Number((BigInt(user.id) >> 22n) % 6n);
  return `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
}

export function guildIconUrl(guild: { id: string; icon: string | null }, size = 64) {
  if (!guild.icon) return null;
  return `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=${size}`;
}

/** Discord channel type → label (unknown types stay dynamic as `Type N`). */
const CHANNEL_TYPE_LABELS: Record<number, string> = {
  0: 'Text',
  1: 'DM',
  2: 'Voice',
  3: 'Group DM',
  4: 'Category',
  5: 'Announcement',
  10: 'Announcement thread',
  11: 'Public thread',
  12: 'Private thread',
  13: 'Stage',
  14: 'Directory',
  15: 'Forum',
  16: 'Media',
};

export function channelTypeLabel(type: number) {
  return CHANNEL_TYPE_LABELS[type] ?? `Type ${type}`;
}

export function isGuildCategory(type: number) {
  return type === 4;
}
