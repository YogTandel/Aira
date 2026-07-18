const SPOTIFY_TRACK_IN_URL =
  /(?:https?:\/\/)?(?:open\.)?spotify\.com\/(?:intl-[a-z]{2}\/)?track\/([A-Za-z0-9]+)/i;
const SPOTIFY_TRACK_URI = /^spotify:track:([A-Za-z0-9]+)/i;

import { cacheGetJson, cacheSetJson } from '@/lib/cache';
import { logger } from '@/utils/logger';

const SPOTIFY_TOKEN_KEY = 'aira:spotify:token';
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

export type SpotifyTrackMeta = {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationMs: number;
  thumbnail: string;
  explicit: boolean;
  /** Canonical open.spotify.com URL for this track. */
  url?: string;
  isrc?: string;
};

export type SongLinkPlaybackUrls = {
  deezerUrl: string | null;
  youtubeMusicUrl: string | null;
  youtubeUrl: string | null;
  appleMusicUrl: string | null;
};

export type EnrichedTrackMeta = {
  thumbnail?: string;
  title?: string;
  author?: string;
  album?: string;
  length?: number;
  isExplicit?: boolean;
  spotifyUrl?: string;
  id?: string;
};

function positiveMs(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** Lavalink-reported stream length. */
export function getStreamLengthMs(track: any) {
  const info = track?.info ?? {};
  return positiveMs(info.length) || positiveMs(info.duration);
}

/** Spotify / catalog length when we rematched from Spotify. */
export function getCatalogLengthMs(track: any) {
  return positiveMs(track?.spotifyMeta?.length);
}

/**
 * Display / queue duration.
 * Prefer stream length when it agrees with catalog.
 * If the stream is a long remix/mix (~1.35× or +90s), trust catalog
 * so Billie Jean doesn't show as 14:32 after a bad YouTube rematch.
 */
export function getDisplayLengthMs(track: any) {
  const stream = getStreamLengthMs(track);
  const catalog = positiveMs(track?.spotifyMeta?.length);
  if (!stream) return catalog;
  if (!catalog) return stream;

  const ratio = stream / catalog;
  if (ratio >= 1.35 || stream - catalog >= 90_000) return catalog;
  if (ratio <= 0.65 || catalog - stream >= 90_000) return stream;
  return stream;
}

export function getEnrichedTrackInfo(track: any) {
  const info = track?.info ?? {};
  const enriched = track?.spotifyMeta as EnrichedTrackMeta | undefined;

  return {
    title: enriched?.title ?? info.title,
    author: enriched?.author ?? info.author,
    thumbnail:
      enriched?.thumbnail ?? info.thumbnail ?? info.artworkUrl ?? info.imageUrl,
    length: getDisplayLengthMs(track),
    isExplicit: enriched?.isExplicit ?? info.isExplicit ?? info.explicit,
    /** Prefer Spotify catalog URL when we resolved from a Spotify link. */
    uri: enriched?.spotifyUrl ?? info.uri ?? '',
  };
}

/** Prefer Aira env names; also accept Aria-Melody `SPOTIFY_CLIENTID` / `SPOTIFY_SECRET`. */
export function getSpotifyCredentials() {
  const clientId =
    process.env.SPOTIFY_CLIENT_ID?.trim() || process.env.SPOTIFY_CLIENTID?.trim() || '';
  const clientSecret =
    process.env.SPOTIFY_CLIENT_SECRET?.trim() || process.env.SPOTIFY_SECRET?.trim() || '';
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

const SPOTIFY_PLAYLIST_IN_URL =
  /(?:https?:\/\/)?(?:open\.)?spotify\.com\/(?:intl-[a-z]{2}\/)?playlist\/([A-Za-z0-9]{22})/i;
const SPOTIFY_ALBUM_IN_URL =
  /(?:https?:\/\/)?(?:open\.)?spotify\.com\/(?:intl-[a-z]{2}\/)?album\/([A-Za-z0-9]{22})/i;

export function extractSpotifyPlaylistId(value: string) {
  return value.match(SPOTIFY_PLAYLIST_IN_URL)?.[1] ?? null;
}

export function extractSpotifyAlbumId(value: string) {
  return value.match(SPOTIFY_ALBUM_IN_URL)?.[1] ?? null;
}

export type SpotifyPlaylistTrackRef = {
  id: string;
  url: string;
  title: string;
  artist: string;
};

export type SpotifyPlaylistCatalog = {
  id: string;
  name: string;
  kind: 'playlist' | 'album';
  tracks: SpotifyPlaylistTrackRef[];
};

/** Public playlist/album track list via client-credentials Web API. */
export async function fetchSpotifyCollectionCatalog(
  urlOrId: string,
  limit = 100,
): Promise<SpotifyPlaylistCatalog | null> {
  const token = await getAccessToken();
  if (!token) return null;

  const playlistId = extractSpotifyPlaylistId(urlOrId);
  const albumId = extractSpotifyAlbumId(urlOrId);
  if (!playlistId && !albumId) return null;

  try {
    if (playlistId) {
      const metaRes = await fetch(`https://api.spotify.com/v1/playlists/${playlistId}?fields=id,name`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const meta = (await metaRes.json()) as { id?: string; name?: string };
      if (!metaRes.ok || !meta.id) {
        logger.warn(`[Spotify] playlist meta ${metaRes.status} for ${playlistId}`);
        return null;
      }

      const tracks: SpotifyPlaylistTrackRef[] = [];
      let offset = 0;
      while (tracks.length < limit) {
        const pageSize = Math.min(100, limit - tracks.length);
        const res = await fetch(
          `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=${pageSize}&offset=${offset}&fields=items(track(id,name,artists(name),external_urls)),next`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const data = (await res.json()) as {
          items?: Array<{
            track?: {
              id?: string;
              name?: string;
              artists?: Array<{ name?: string }>;
              external_urls?: { spotify?: string };
            } | null;
          }>;
          next?: string | null;
        };
        if (!res.ok) {
          logger.warn(`[Spotify] playlist tracks ${res.status} for ${playlistId}`);
          break;
        }

        for (const item of data.items ?? []) {
          const track = item.track;
          if (!track?.id || !track.name) continue;
          tracks.push({
            id: track.id,
            url: track.external_urls?.spotify ?? `https://open.spotify.com/track/${track.id}`,
            title: track.name,
            artist: track.artists?.map((a) => a.name).filter(Boolean).join(', ') || 'Unknown',
          });
        }

        if (!data.next || (data.items?.length ?? 0) === 0) break;
        offset += pageSize;
      }

      if (!tracks.length) return null;
      return { id: meta.id, name: meta.name ?? 'Playlist', kind: 'playlist', tracks };
    }

    const albumRes = await fetch(`https://api.spotify.com/v1/albums/${albumId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const album = (await albumRes.json()) as {
      id?: string;
      name?: string;
      tracks?: {
        items?: Array<{
          id?: string;
          name?: string;
          artists?: Array<{ name?: string }>;
          external_urls?: { spotify?: string };
        }>;
      };
    };
    if (!albumRes.ok || !album.id) {
      logger.warn(`[Spotify] album ${albumRes.status} for ${albumId}`);
      return null;
    }

    const tracks = (album.tracks?.items ?? [])
      .filter((t) => t.id && t.name)
      .slice(0, limit)
      .map((t) => ({
        id: t.id!,
        url: t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`,
        title: t.name!,
        artist: t.artists?.map((a) => a.name).filter(Boolean).join(', ') || 'Unknown',
      }));

    if (!tracks.length) return null;
    return { id: album.id, name: album.name ?? 'Album', kind: 'album', tracks };
  } catch (err: any) {
    logger.warn(`[Spotify] collection catalog failed: ${err?.message ?? err}`);
    return null;
  }
}

async function getAccessToken() {
  const creds = getSpotifyCredentials();
  if (!creds) {
    logger.warn(
      '[Spotify] Missing SPOTIFY_CLIENT_ID / SPOTIFY_CLIENT_SECRET (or Aria-Melody SPOTIFY_CLIENTID / SPOTIFY_SECRET)',
    );
    return null;
  }

  const cached = await cacheGetJson<{ accessToken: string; expiresAt: number }>(SPOTIFY_TOKEN_KEY);
  if (cached && Date.now() < cached.expiresAt - 60_000) {
    return cached.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: creds.clientId,
    client_secret: creds.clientSecret,
  });

  try {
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
      logger.warn(`[Spotify] token failed: ${data.error ?? res.status}`);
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
  } catch (err: any) {
    logger.warn(`[Spotify] token request threw: ${err?.message ?? err}`);
    return null;
  }
}

async function fetchSpotifyTrackMetaApi(trackId: string): Promise<SpotifyTrackMeta | null> {
  const token = await getAccessToken();
  if (!token) return null;

  try {
    const res = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = (await res.json()) as {
      id?: string;
      name?: string;
      explicit?: boolean;
      duration_ms?: number;
      external_ids?: { isrc?: string };
      external_urls?: { spotify?: string };
      artists?: Array<{ name?: string }>;
      album?: { name?: string; images?: Array<{ url?: string }> };
      error?: { message?: string; status?: number };
    };

    if (!res.ok || !data.id) {
      logger.warn(
        `[Spotify] Web API ${res.status} for ${trackId}: ${data.error?.message ?? 'no data'}`,
      );
      return null;
    }

    const images = data.album?.images ?? [];
    // Prefer mid-size art (~300px) — closest to Discord Spotify embeds; [0] is often huge.
    const thumbnail = images[1]?.url ?? images[0]?.url ?? images[2]?.url ?? '';

    return {
      id: data.id,
      title: data.name ?? 'Unknown Track',
      artist: data.artists?.[0]?.name ?? 'Unknown Artist',
      album: data.album?.name ?? '',
      durationMs: data.duration_ms ?? 0,
      thumbnail,
      explicit: Boolean(data.explicit),
      url: data.external_urls?.spotify ?? `https://open.spotify.com/track/${data.id}`,
      isrc: data.external_ids?.isrc,
    };
  } catch (err: any) {
    logger.warn(`[Spotify] Web API threw for ${trackId}: ${err?.message ?? err}`);
    return null;
  }
}

/** No OAuth — works even when Spotify Web API returns 502 (common via WARP/proxy). */
async function fetchSpotifyTrackMetaOEmbed(trackId: string): Promise<SpotifyTrackMeta | null> {
  const url = `https://open.spotify.com/track/${trackId}`;
  try {
    const res = await fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': BROWSER_UA,
        },
      },
    );
    if (!res.ok) {
      logger.warn(`[Spotify] oEmbed ${res.status} for ${trackId}`);
      return null;
    }

    const data = (await res.json()) as {
      title?: string;
      thumbnail_url?: string;
    };

    const rawTitle = String(data.title ?? '').trim();
    if (!rawTitle) return null;

    let title = rawTitle;
    let artist = 'Unknown Artist';
    const byMatch = rawTitle.match(/^(.*?)\s+by\s+(.+)$/i);
    if (byMatch) {
      title = byMatch[1]!.trim();
      artist = byMatch[2]!.trim();
    }

    return {
      id: trackId,
      title,
      artist,
      album: '',
      durationMs: 0,
      thumbnail: data.thumbnail_url ?? '',
      explicit: false,
    };
  } catch (err: any) {
    logger.warn(`[Spotify] oEmbed failed for ${trackId}: ${err?.message ?? err}`);
    return null;
  }
}

/**
 * Odesli / song.link — cross-platform links for THIS Spotify track id (same recording).
 * Prefer Deezer (direct audio) over YouTube mirrors that often pick another version.
 */
export async function fetchSongLinkPlaybackUrls(
  trackId: string,
): Promise<SongLinkPlaybackUrls | null> {
  const spotifyUrl = `https://open.spotify.com/track/${trackId}`;
  try {
    const res = await fetch(
      `https://api.song.link/v1-alpha.1/links?url=${encodeURIComponent(spotifyUrl)}&userCountry=US`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': BROWSER_UA,
        },
      },
    );
    if (!res.ok) {
      logger.warn(`[Spotify] song.link playback ${res.status} for ${trackId}`);
      return null;
    }

    const data = (await res.json()) as {
      linksByPlatform?: {
        deezer?: { url?: string };
        youtubeMusic?: { url?: string };
        youtube?: { url?: string };
        appleMusic?: { url?: string };
      };
    };

    const deezerUrl = String(data.linksByPlatform?.deezer?.url ?? '').trim() || null;
    const youtubeMusicUrl = String(data.linksByPlatform?.youtubeMusic?.url ?? '').trim() || null;
    const youtubeUrl = String(data.linksByPlatform?.youtube?.url ?? '').trim() || null;
    const appleMusicUrl = String(data.linksByPlatform?.appleMusic?.url ?? '').trim() || null;
    if (!deezerUrl && !youtubeMusicUrl && !youtubeUrl && !appleMusicUrl) return null;

    return { deezerUrl, youtubeMusicUrl, youtubeUrl, appleMusicUrl };
  } catch (err: any) {
    logger.warn(`[Spotify] song.link playback failed for ${trackId}: ${err?.message ?? err}`);
    return null;
  }
}

/** Resolve the exact Deezer track for a Spotify ISRC (same recording). */
export async function fetchDeezerTrackUrlByIsrc(isrc: string): Promise<string | null> {
  const clean = isrc.replace(/[^A-Za-z0-9]/g, '').trim();
  if (!clean) return null;

  try {
    const res = await fetch(`https://api.deezer.com/track/isrc:${encodeURIComponent(clean)}`, {
      headers: { Accept: 'application/json', 'User-Agent': BROWSER_UA },
    });
    if (!res.ok) return null;

    const data = (await res.json()) as {
      id?: number | string;
      link?: string;
      duration?: number;
      error?: unknown;
    };
    if (data.error || !data.id) return null;

    return data.link?.trim() || `https://www.deezer.com/track/${data.id}`;
  } catch (err: any) {
    logger.warn(`[Spotify] Deezer ISRC lookup failed for ${isrc}: ${err?.message ?? err}`);
    return null;
  }
}

/**
 * Odesli / song.link — often reachable when Spotify.com is blocked on VPS IPs.
 */
async function fetchSpotifyTrackMetaSongLink(trackId: string): Promise<SpotifyTrackMeta | null> {
  const spotifyUrl = `https://open.spotify.com/track/${trackId}`;
  try {
    const res = await fetch(
      `https://api.song.link/v1-alpha.1/links?url=${encodeURIComponent(spotifyUrl)}&userCountry=US`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': BROWSER_UA,
        },
      },
    );
    if (!res.ok) {
      logger.warn(`[Spotify] song.link ${res.status} for ${trackId}`);
      return null;
    }

    const data = (await res.json()) as {
      entitiesByUniqueId?: Record<
        string,
        {
          id?: string;
          type?: string;
          title?: string;
          artistName?: string;
          thumbnailUrl?: string;
        }
      >;
      linksByPlatform?: { spotify?: { entityUniqueId?: string } };
    };

    const entityId = data.linksByPlatform?.spotify?.entityUniqueId;
    const entity =
      (entityId && data.entitiesByUniqueId?.[entityId]) ||
      Object.values(data.entitiesByUniqueId ?? {}).find((e) => e?.type === 'song');

    const title = String(entity?.title ?? '').trim();
    const artist = String(entity?.artistName ?? '').trim();
    if (!title) return null;

    return {
      id: trackId,
      title,
      artist: artist || 'Unknown Artist',
      album: '',
      durationMs: 0,
      thumbnail: entity?.thumbnailUrl ?? '',
      explicit: false,
    };
  } catch (err: any) {
    logger.warn(`[Spotify] song.link failed for ${trackId}: ${err?.message ?? err}`);
    return null;
  }
}

export async function fetchSpotifyTrackMeta(trackId: string): Promise<SpotifyTrackMeta | null> {
  const fromApi = await fetchSpotifyTrackMetaApi(trackId);
  if (fromApi) return fromApi;

  // Prefer song.link when possible — Spotify oEmbed often returns title only (no "by Artist").
  const fromSongLink = await fetchSpotifyTrackMetaSongLink(trackId);
  if (fromSongLink) return fromSongLink;

  return fetchSpotifyTrackMetaOEmbed(trackId);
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
    spotifyUrl: meta.url ?? `https://open.spotify.com/track/${meta.id}`,
    id: meta.id,
  } satisfies EnrichedTrackMeta;

  return track;
}
