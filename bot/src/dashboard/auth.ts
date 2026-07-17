import { createHmac, timingSafeEqual } from 'node:crypto';

export type DashboardSession = {
  accessToken: string;
  userId: string;
  username: string;
  globalName: string | null;
  avatar: string | null;
  exp: number;
};

function sessionSecret() {
  return (
    process.env.SESSION_SECRET?.trim() ||
    process.env.SPOTIFY_OAUTH_STATE_SECRET?.trim() ||
    ''
  );
}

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

export function verifyDashboardSession(token: string | null | undefined): DashboardSession | null {
  const secret = sessionSecret();
  if (!token || !secret) return null;

  const [body, sig] = token.split('.');
  if (!body || !sig) return null;

  const expected = createHmac('sha256', secret).update(body).digest();
  const got = fromB64url(sig);
  if (got.length !== expected.length || !timingSafeEqual(got, expected)) return null;

  try {
    const payload = JSON.parse(fromB64url(body).toString('utf8')) as DashboardSession;
    if (!payload.accessToken || !payload.userId || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function bearerToken(authHeader: string | null | undefined) {
  const h = authHeader || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

const MANAGE_GUILD = 0x20n;
const ADMINISTRATOR = 0x8n;

export function canManageGuildPermissions(permissions: string) {
  try {
    const bits = BigInt(permissions);
    return (bits & ADMINISTRATOR) === ADMINISTRATOR || (bits & MANAGE_GUILD) === MANAGE_GUILD;
  } catch {
    return false;
  }
}

export async function assertGuildAccess(session: DashboardSession, guildId: string) {
  const res = await fetch('https://discord.com/api/v10/users/@me/guilds', {
    headers: { Authorization: `Bearer ${session.accessToken}` },
  });

  if (!res.ok) {
    throw Object.assign(new Error('Failed to verify guild access'), { status: 502 });
  }

  const guilds = (await res.json()) as Array<{
    id: string;
    owner: boolean;
    permissions: string;
  }>;

  const guild = guilds.find((g) => g.id === guildId);
  if (!guild || (!guild.owner && !canManageGuildPermissions(guild.permissions))) {
    throw Object.assign(new Error('Missing Manage Server permission'), { status: 403 });
  }
}

export function isDevUser(userId: string) {
  try {
    const devs = JSON.parse(process.env.DEVS_IDS || '[]') as string[];
    return devs.includes(userId);
  } catch {
    return false;
  }
}
