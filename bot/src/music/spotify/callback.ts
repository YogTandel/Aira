import type { Client } from 'discord.js';
import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { upsertSpotifyLink } from '@/music/spotify/db';
import {
  consumeOAuthState,
  exchangeAuthorizationCode,
  expiresAtFromSeconds,
  spotifyAvatarUrl,
} from '@/music/spotify/oauth';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

const FALLBACK_ICON = 'https://cdn.discordapp.com/embed/avatars/0.png';

function htmlPage(title: string, body: string): Response {
  const html = `
    <!DOCTYPE html>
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
    </html>
  `;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

async function sendSpotifyLinkedDm(
  client: Client | undefined,
  discordUserId: string,
  profile: { displayName: string; spotifyUserId: string; avatarUrl: string | null },
) {
  if (!client) return;

  try {
    const user = await client.users.fetch(discordUserId);
    const container = new ContainerBuilder().addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `${icons.tick} **Spotify linked**`,
              ``,
              `> Connected as **${profile.displayName}**`,
              `> You can use \`/spotify playlists\`, \`/spotify liked\`, and \`/spotify recent\` in a server.`,
              `> [Open Spotify profile](https://open.spotify.com/user/${profile.spotifyUserId})`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            typeof profile.avatarUrl === 'string' && /^https?:\/\//i.test(profile.avatarUrl)
              ? profile.avatarUrl
              : FALLBACK_ICON,
          ),
        ),
    );

    await user.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    logger.warn(`[SpotifyOAuth] Could not DM ${discordUserId}: ${(err as Error).message}`);
  }
}

export async function handleSpotifyOAuthCallback(
  request: Request,
  client?: Client,
): Promise<Response> {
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
    return htmlPage(
      'Missing code',
      'Invalid callback. Run <code>/spotify link</code> again in Discord.',
    );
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

    const displayName = me.display_name || me.id;
    const avatarUrl = spotifyAvatarUrl(me.id, me.images);

    await upsertSpotifyLink({
      userId: stateResult.userId,
      spotifyUserId: me.id,
      displayName,
      avatarUrl,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: expiresAtFromSeconds(tokens.expires_in),
      scope: tokens.scope ?? null,
    });

    void sendSpotifyLinkedDm(client, stateResult.userId, {
      displayName,
      spotifyUserId: me.id,
      avatarUrl,
    });

    return htmlPage(
      'Spotify linked',
      'Your Spotify account is connected to Aira. Check your Discord DMs, then you can close this tab.',
    );
  } catch (err) {
    return htmlPage('Link failed', (err as Error).message || 'Unexpected error.');
  }
}
