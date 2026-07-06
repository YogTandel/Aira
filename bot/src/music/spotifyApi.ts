const SPOTIFY_TRACK_IN_URL =
  /(?:https?:\/\/)?(?:open\.)?spotify\.com\/track\/([A-Za-z0-9]+)/i;
const SPOTIFY_TRACK_URI = /^spotify:track:([A-Za-z0-9]+)/i;

import { cacheGetJson, cacheSetJson } from '@/lib/cache';

const SPOTIFY_TOKEN_KEY = 'aira:spotify:token';

export type SpotifyTrackMeta = {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  thumbnail: string;
  explicit: boolean;
};

export type EnrichedTrackMeta = {
  thumbnail?: string;
  title?: string;
  author?: string;
  album?: string;
  length?: number;
  isExplicit?: boolean;
};

function getCredentials() {
  const clientId = process.env.SPOTIFY_CLIENT_ID?.trim();
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

export function extractSpotifyTrackId(value: string) {
  const urlMatch = value.match(SPOTIFY_TRACK_IN_URL);
  if (urlMatch?.[1]) return urlMatch[1];

  const uriMatch = value.match(SPOTIFY_TRACK_URI);
  if (uriMatch?.[1]) return uriMatch[1];

  return null;
}

export function getEnrichedTrackInfo(track: any) {
  const info = track?.info ?? {};
  const enriched = track?.spotifyMeta as EnrichedTrackMeta | undefined;

  return {
    title: enriched?.title ?? info.title,
    author: enriched?.author ?? info.author,
    thumbnail:
      enriched?.thumbnail ?? info.thumbnail ?? info.artworkUrl ?? info.imageUrl,
    length: enriched?.length ?? info.length,
    isExplicit: enriched?.isExplicit ?? info.isExplicit ?? info.explicit,
  };
}

async function getAccessToken() {
  const creds = getCredentials();
  if (!creds) return null;

  const cached = await cacheGetJson<{ accessToken: string; expiresAt: number }>(SPOTIFY_TOKEN_KEY);
  if (cached && Date.now() < cached.expiresAt - 60_000) {
    return cached.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });

  const data = (await res.json()) as {
    access_token?: string;
    expires_in?: number;
    error?: string;
  };

  if (!res.ok || !data.access_token) {
    return null;
  }

  const expiresIn = data.expires_in ?? 3600;
  await cacheSetJson(
    SPOTIFY_TOKEN_KEY,
    {
      accessToken: data.access_token,
      expiresAt: Date.now() + expiresIn * 1000,
    },
    expiresIn,
  );

  return data.access_token;
}

export async function fetchSpotifyTrackMeta(trackId: string): Promise<SpotifyTrackMeta | null> {
  const token = await getAccessToken();
  if (!token) return null;

  const res = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  const data = (await res.json()) as {
    id?: string;
    name?: string;
    explicit?: boolean;
    duration_ms?: number;
    artists?: Array<{ name?: string }>;
    album?: { name?: string; images?: Array<{ url?: string }> };
    error?: { message?: string };
  };

  if (!res.ok || !data.id) return null;

  const images = data.album?.images ?? [];
  const thumbnail = images[0]?.url ?? images[1]?.url ?? '';

  return {
    id: data.id,
    title: data.name ?? 'Unknown Track',
    artist: data.artists?.[0]?.name ?? 'Unknown Artist',
    album: data.album?.name ?? '',
    durationMs: data.duration_ms ?? 0,
    thumbnail,
    explicit: Boolean(data.explicit),
  };
}

/** Attach Spotify metadata without mutating Riffy's readonly track.info. */
export async function enrichTrackFromSpotify(track: any) {
  if (!track?.info) return track;

  const info = track.info;
  const spotifyId =
    extractSpotifyTrackId(info.uri ?? '') ||
    (info.sourceName === 'spotify' && info.identifier ? String(info.identifier) : null);

  if (!spotifyId) return track;

  const meta = await fetchSpotifyTrackMeta(spotifyId);
  if (!meta) return track;

  track.spotifyMeta = {
    thumbnail: meta.thumbnail || undefined,
    title: meta.title,
    author: meta.artist,
    album: meta.album || undefined,
    length: meta.durationMs > 0 ? meta.durationMs : undefined,
    isExplicit: meta.explicit,
  } satisfies EnrichedTrackMeta;

  return track;
}
