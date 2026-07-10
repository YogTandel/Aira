import { upsertSpotifyLink } from '@/music/spotify/db';
import {
  consumeOAuthState,
  exchangeAuthorizationCode,
  expiresAtFromSeconds,
  spotifyAvatarUrl,
} from '@/music/spotify/oauth';

function htmlPage(title: string, body: string): Response {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title} · Aira</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0b0d10; color: #e8eaed;
      display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; }
    .card { max-width: 420px; padding: 2rem; border-radius: 12px; background: #151920;
      border: 1px solid #2a3140; text-align: center; }
    h1 { font-size: 1.25rem; margin: 0 0 0.75rem; }
    p { margin: 0; color: #9aa3b2; line-height: 1.5; }
    a { color: #1db954; }
  </style>
</head>
<body>
  <div class="card">
    <h1>${title}</h1>
    <p>${body}</p>
  </div>
</body>
</html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

export async function handleSpotifyOAuthCallback(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const error = url.searchParams.get('error');
  const errorDesc = url.searchParams.get('error_description');
  if (error) {
    return htmlPage(
      'Link cancelled',
      errorDesc || error || 'Spotify authorization was denied. You can close this tab.',
    );
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state) {
    return htmlPage('Missing code', 'Invalid callback. Run <code>/spotify link</code> again in Discord.');
  }

  const stateResult = await consumeOAuthState(state);
  if (!stateResult.ok) {
    return htmlPage('Link failed', stateResult.message);
  }

  try {
    const tokens = await exchangeAuthorizationCode(code);
    if (!tokens.refresh_token) {
      return htmlPage(
        'Link failed',
        'Spotify did not return a refresh token. Unlink the app in Spotify account settings, then try again.',
      );
    }

    const meRes = await fetch('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const me = (await meRes.json()) as {
      id?: string;
      display_name?: string;
      images?: { url?: string }[];
      error?: { message?: string };
    };

    if (!meRes.ok || !me.id) {
      return htmlPage('Link failed', me.error?.message || 'Could not load Spotify profile.');
    }

    await upsertSpotifyLink({
      userId: stateResult.userId,
      spotifyUserId: me.id,
      displayName: me.display_name || me.id,
      avatarUrl: spotifyAvatarUrl(me.id, me.images),
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: expiresAtFromSeconds(tokens.expires_in),
      scope: tokens.scope ?? null,
    });

    return htmlPage(
      'Spotify linked',
      'Your Spotify account is connected to Aira. You can close this tab and return to Discord.',
    );
  } catch (err) {
    return htmlPage('Link failed', (err as Error).message || 'Unexpected error.');
  }
}
