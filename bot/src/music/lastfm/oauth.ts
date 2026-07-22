import { cacheDel, cacheGetJson, cacheSetJson } from '@/lib/cache';
import { buildLastFmAuthorizeUrl, getLastFmApiKey, getRequestToken } from '@/music/lastfm/client';

const TOKEN_TTL_SECONDS = 600; // Last.fm request tokens are valid ~10 minutes unauthorized
const TOKEN_CACHE_PREFIX = 'aira:lastfm:oauth:';

export function getLastFmCallbackUrl(): string | null {
  return (
    process.env.LASTFM_CALLBACK_URL?.trim() ||
    // Fall back to the same ngrok domain used for Spotify, swapping the path.
    process.env.SPOTIFY_REDIRECT_URI?.trim()?.replace(/\/spotify\/callback\/?$/, '/lastfm/callback') ||
    null
  );
}

/** Creates a Last.fm web-auth URL and remembers which Discord user requested it. */
export async function createLastFmAuthUrl(discordUserId: string): Promise<string | null> {
  const apiKey = getLastFmApiKey();
  if (!apiKey) return null;

  const token = await getRequestToken();
  await cacheSetJson(`${TOKEN_CACHE_PREFIX}${token}`, { userId: discordUserId }, TOKEN_TTL_SECONDS);

  return buildLastFmAuthorizeUrl(apiKey, token);
}

export async function consumeLastFmToken(
  token: string,
): Promise<{ ok: true; userId: string } | { ok: false; message: string }> {
  const cached = await cacheGetJson<{ userId: string }>(`${TOKEN_CACHE_PREFIX}${token}`);
  if (!cached) {
    return { ok: false, message: 'This link expired or was already used — run the login command again.' };
  }

  await cacheDel(`${TOKEN_CACHE_PREFIX}${token}`);
  return { ok: true, userId: cached.userId };
}
