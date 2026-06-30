import { createRequire } from 'node:module';

import { logger } from '@/utils/logger';

const require = createRequire(import.meta.url);
const { Spotify } = require('riffy-spotify') as {
  Spotify: new (options: { clientId: string; clientSecret: string }) => unknown;
};

export function createSpotifyPlugin() {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    logger.warn(
      '[Music] SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET missing — Spotify links will not resolve',
    );
    return null;
  }

  return new Spotify({ clientId, clientSecret });
}
