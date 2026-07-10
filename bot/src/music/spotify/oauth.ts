import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { cacheDel, cacheGetJson, cacheSetJson } from '@/lib/cache';

export const SPOTIFY_OAUTH_SCOPES = [
  'user-read-private',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-library-read',
  'user-read-recently-played',
].join(' ');

const STATE_TTL_SECONDS = 600;
const STATE_CACHE_PREFIX = 'aira:spotify:oauth:';

export type SpotifyOAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  stateSecret: string;
};

export function getSpotifyOAuthConfig(): SpotifyOAuthConfig | null {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI?.trim();
  const stateSecret =
    process.env.SPOTIFY_OAUTH_STATE_SECRET?.trim() ||
    process.env.SPOTIFY_CLIENT_SECRET?.trim() ||
    '';

  if (!clientId || !clientSecret || !redirectUri || !stateSecret) return null;
  return { clientId, clientSecret, redirectUri, stateSecret };
}

function signPayload(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function createSpotifyAuthUrl(discordUserId: string): Promise<string | null> {
  const config = getSpotifyOAuthConfig();
  if (!config) return null;

  const nonce = randomBytes(16).toString('hex');
  const payload = Buffer.from(
    JSON.stringify({
      u: discordUserId,
      n: nonce,
      exp: Date.now() + STATE_TTL_SECONDS * 1000,
    }),
  ).toString('base64url');
  const sig = signPayload(payload, config.stateSecret);
  const state = `${payload}.${sig}`;

  await cacheSetJson(`${STATE_CACHE_PREFIX}${nonce}`, { userId: discordUserId }, STATE_TTL_SECONDS);

  const params = new URLSearchParams({
    client_id: config.clientId,
    response_type: 'code',
    redirect_uri: config.redirectUri,
    scope: SPOTIFY_OAUTH_SCOPES,
    state,
    show_dialog: 'true',
  });

  return `https://accounts.spotify.com/authorize?${params.toString()}`;
}

export async function consumeOAuthState(
  state: string,
): Promise<{ ok: true; userId: string } | { ok: false; message: string }> {
  const config = getSpotifyOAuthConfig();
  if (!config) return { ok: false, message: 'Spotify OAuth is not configured' };

  const [payload, sig] = state.split('.');
  if (!payload || !sig) return { ok: false, message: 'Invalid state' };

  const expected = signPayload(payload, config.stateSecret);
  if (!safeEqual(sig, expected)) return { ok: false, message: 'Invalid state signature' };

  let parsed: { u?: string; n?: string; exp?: number };
  try {
    parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, message: 'Invalid state payload' };
  }

  if (!parsed.u || !parsed.n || !parsed.exp) {
    return { ok: false, message: 'Invalid state payload' };
  }
  if (Date.now() > parsed.exp) return { ok: false, message: 'Link expired — try /spotify link again' };

  const cached = await cacheGetJson<{ userId: string }>(`${STATE_CACHE_PREFIX}${parsed.n}`);
  if (!cached || cached.userId !== parsed.u) {
    return { ok: false, message: 'State already used or expired' };
  }

  await cacheDel(`${STATE_CACHE_PREFIX}${parsed.n}`);
  return { ok: true, userId: parsed.u };
}

export type SpotifyTokenResponse = {
  access_token: string;
  token_type: string;
  scope?: string;
  expires_in: number;
  refresh_token?: string;
};

export async function exchangeAuthorizationCode(code: string): Promise<SpotifyTokenResponse> {
  const config = getSpotifyOAuthConfig();
  if (!config) throw new Error('Spotify OAuth is not configured');

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: config.redirectUri,
  });

  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  const data = (await res.json()) as SpotifyTokenResponse & { error?: string; error_description?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Token exchange failed');
  }
  return data;
}

export async function refreshAccessToken(refreshToken: string): Promise<SpotifyTokenResponse> {
  const config = getSpotifyOAuthConfig();
  if (!config) throw new Error('Spotify OAuth is not configured');

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString('base64');
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  const data = (await res.json()) as SpotifyTokenResponse & { error?: string; error_description?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Token refresh failed');
  }
  return data;
}

export function expiresAtFromSeconds(expiresIn: number): string {
  return new Date(Date.now() + expiresIn * 1000).toISOString();
}

export function spotifyAvatarUrl(userId: string, images?: { url?: string }[]): string | null {
  const fromApi = images?.find((img) => img.url)?.url;
  if (fromApi) return fromApi;
  return null;
}
