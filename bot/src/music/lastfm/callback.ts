import type { Client } from 'discord.js';
import { ContainerBuilder, MessageFlags, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { getSession, LastFmError } from '@/music/lastfm/client';
import { upsertLastFmLink } from '@/music/lastfm/db';
import { consumeLastFmToken } from '@/music/lastfm/oauth';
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
        a { color: #d51007; }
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

async function sendLastFmLinkedDm(client: Client | undefined, discordUserId: string, username: string) {
  if (!client) return;

  try {
    const user = await client.users.fetch(discordUserId);
    const container = new ContainerBuilder().addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `${icons.tick} **Last.fm connected**`,
              ``,
              `> Connected as **${username}**`,
              `> I'll scrobble the tracks you listen to through Aira's music player.`,
              `> [Open Last.fm profile](https://www.last.fm/user/${encodeURIComponent(username)})`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(FALLBACK_ICON)),
    );

    await user.send({ components: [container], flags: MessageFlags.IsComponentsV2 });
  } catch (err) {
    logger.warn(`[LastFmOAuth] Could not DM ${discordUserId}: ${(err as Error).message}`);
  }
}

export async function handleLastFmOAuthCallback(request: Request, client?: Client): Promise<Response> {
  const url = new URL(request.url);
  const token = url.searchParams.get('token');

  if (!token) {
    return htmlPage('Missing token', 'Invalid callback. Run <code>/music lastfm login</code> again in Discord.');
  }

  const stateResult = await consumeLastFmToken(token);
  if (!stateResult.ok) {
    return htmlPage('Link failed', stateResult.message);
  }

  try {
    const session = await getSession(token);

    await upsertLastFmLink({
      userId: stateResult.userId,
      username: session.username,
      sessionKey: session.sessionKey,
      enabled: true,
    });

    void sendLastFmLinkedDm(client, stateResult.userId, session.username);

    return htmlPage(
      'Last.fm connected',
      'Your Last.fm account is connected to Aira. Check your Discord DMs, then you can close this tab.',
    );
  } catch (err) {
    const message = err instanceof LastFmError ? err.message : (err as Error).message || 'Unexpected error.';
    return htmlPage('Link failed', message);
  }
}
