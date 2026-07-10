import {
  getSpotifyLink,
  updateSpotifyTokens,
  type SpotifyLink,
} from '@/music/spotify/db';
import {
  expiresAtFromSeconds,
  refreshAccessToken,
  spotifyAvatarUrl,
} from '@/music/spotify/oauth';

export type SpotifyUserProfile = {
  id: string;
  displayName: string;
  avatarUrl: string | null;
};

export type SpotifyPlaylistSummary = {
  id: string;
  name: string;
  trackCount: number;
  imageUrl?: string;
  ownerName?: string;
};

export type SpotifyTrackRef = {
  id: string;
  name: string;
  artists: string;
  url: string;
};

async function ensureAccessToken(link: SpotifyLink): Promise<string> {
  const expiresAt = new Date(link.expiresAt).getTime();
  if (Date.now() < expiresAt - 60_000) {
    return link.accessToken;
  }

  const refreshed = await refreshAccessToken(link.refreshToken);
  const expiresAtIso = expiresAtFromSeconds(refreshed.expires_in);
  await updateSpotifyTokens(link.userId, {
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token ?? link.refreshToken,
    expiresAt: expiresAtIso,
    scope: refreshed.scope ?? link.scope,
  });
  return refreshed.access_token;
}

async function spotifyFetch<T>(
  userId: string,
  path: string,
  init?: RequestInit,
): Promise<T> {
  const link = await getSpotifyLink(userId);
  if (!link) throw new Error('Spotify account not linked. Run `/spotify link` first.');

  const token = await ensureAccessToken(link);
  const res = await fetch(`https://api.spotify.com/v1${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    const refreshed = await refreshAccessToken(link.refreshToken);
    const expiresAtIso = expiresAtFromSeconds(refreshed.expires_in);
    await updateSpotifyTokens(userId, {
      accessToken: refreshed.access_token,
      refreshToken: refreshed.refresh_token ?? link.refreshToken,
      expiresAt: expiresAtIso,
      scope: refreshed.scope ?? link.scope,
    });

    const retry = await fetch(`https://api.spotify.com/v1${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${refreshed.access_token}`,
        ...(init?.headers ?? {}),
      },
    });
    if (!retry.ok) {
      const text = await retry.text().catch(() => '');
      throw new Error(`Spotify API error (${retry.status}): ${text.slice(0, 200)}`);
    }
    return (await retry.json()) as T;
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Spotify API error (${res.status}): ${text.slice(0, 200)}`);
  }

  return (await res.json()) as T;
}

export async function fetchSpotifyMe(userId: string): Promise<SpotifyUserProfile> {
  const data = await spotifyFetch<{
    id: string;
    display_name?: string;
    images?: { url?: string }[];
  }>(userId, '/me');

  return {
    id: data.id,
    displayName: data.display_name || data.id,
    avatarUrl: spotifyAvatarUrl(data.id, data.images),
  };
}

export async function fetchSpotifyPlaylists(
  userId: string,
  limit = 50,
  offset = 0,
): Promise<{ items: SpotifyPlaylistSummary[]; total: number; nextOffset: number | null }> {
  const data = await spotifyFetch<{
    items?: {
      id: string;
      name: string;
      tracks?: { total?: number };
      images?: { url?: string }[];
      owner?: { display_name?: string };
    }[];
    total?: number;
    next?: string | null;
  }>(userId, `/me/playlists?limit=${Math.min(limit, 50)}&offset=${offset}`);

  const items = (data.items ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    trackCount: p.tracks?.total ?? 0,
    imageUrl: p.images?.[0]?.url,
    ownerName: p.owner?.display_name,
  }));

  const total = data.total ?? items.length;
  const nextOffset = data.next ? offset + items.length : null;
  return { items, total, nextOffset };
}

function mapTrack(item: {
  id?: string;
  name?: string;
  artists?: { name?: string }[];
  external_urls?: { spotify?: string };
} | null): SpotifyTrackRef | null {
  if (!item?.id) return null;
  return {
    id: item.id,
    name: item.name ?? 'Unknown',
    artists: (item.artists ?? []).map((a) => a.name).filter(Boolean).join(', ') || 'Unknown',
    url: item.external_urls?.spotify ?? `https://open.spotify.com/track/${item.id}`,
  };
}

export async function fetchPlaylistTracks(
  userId: string,
  playlistId: string,
  maxTracks = 100,
): Promise<SpotifyTrackRef[]> {
  const tracks: SpotifyTrackRef[] = [];
  let offset = 0;

  while (tracks.length < maxTracks) {
    const pageSize = Math.min(50, maxTracks - tracks.length);
    const data = await spotifyFetch<{
      items?: { track?: Parameters<typeof mapTrack>[0] }[];
      next?: string | null;
    }>(userId, `/playlists/${encodeURIComponent(playlistId)}/tracks?limit=${pageSize}&offset=${offset}`);

    for (const row of data.items ?? []) {
      const mapped = mapTrack(row.track ?? null);
      if (mapped) tracks.push(mapped);
      if (tracks.length >= maxTracks) break;
    }

    if (!data.next || !(data.items?.length)) break;
    offset += pageSize;
  }

  return tracks;
}

export async function fetchLikedTracks(
  userId: string,
  maxTracks = 100,
): Promise<SpotifyTrackRef[]> {
  const tracks: SpotifyTrackRef[] = [];
  let offset = 0;

  while (tracks.length < maxTracks) {
    const pageSize = Math.min(50, maxTracks - tracks.length);
    const data = await spotifyFetch<{
      items?: { track?: Parameters<typeof mapTrack>[0] }[];
      next?: string | null;
    }>(userId, `/me/tracks?limit=${pageSize}&offset=${offset}`);

    for (const row of data.items ?? []) {
      const mapped = mapTrack(row.track ?? null);
      if (mapped) tracks.push(mapped);
      if (tracks.length >= maxTracks) break;
    }

    if (!data.next || !(data.items?.length)) break;
    offset += pageSize;
  }

  return tracks;
}

export async function fetchRecentlyPlayed(
  userId: string,
  maxTracks = 50,
): Promise<SpotifyTrackRef[]> {
  const data = await spotifyFetch<{
    items?: { track?: Parameters<typeof mapTrack>[0] }[];
  }>(userId, `/me/player/recently-played?limit=${Math.min(maxTracks, 50)}`);

  const seen = new Set<string>();
  const tracks: SpotifyTrackRef[] = [];
  for (const row of data.items ?? []) {
    const mapped = mapTrack(row.track ?? null);
    if (!mapped || seen.has(mapped.id)) continue;
    seen.add(mapped.id);
    tracks.push(mapped);
    if (tracks.length >= maxTracks) break;
  }
  return tracks;
}

export async function findPlaylistByName(
  userId: string,
  name: string,
): Promise<SpotifyPlaylistSummary | null> {
  const needle = name.trim().toLowerCase();
  if (!needle) return null;

  let offset = 0;
  for (;;) {
    const page = await fetchSpotifyPlaylists(userId, 50, offset);
    const exact = page.items.find((p) => p.name.toLowerCase() === needle);
    if (exact) return exact;
    const partial = page.items.find((p) => p.name.toLowerCase().includes(needle));
    if (partial) return partial;
    if (page.nextOffset === null) break;
    offset = page.nextOffset;
    if (offset > 500) break;
  }
  return null;
}
