import { and, asc, count, eq, sql } from 'drizzle-orm';

import { db } from '@/db';
import { musicPlaylistTracks, musicPlaylists } from '@/db/schema';

export const MAX_PLAYLISTS_PER_USER = 20;
export const MAX_TRACKS_PER_PLAYLIST = 100;

export type StoredTrack = {
  trackUri: string;
  title: string;
  author: string;
  artworkUrl: string | null;
};

export type PlaylistSummary = {
  id: string;
  name: string;
  trackCount: number;
  updatedAt: string;
};

export type PlaylistTrackRow = StoredTrack & {
  id: string;
  position: number;
};

function normalizePlaylistName(name: string) {
  return name.trim().replace(/\s+/g, ' ');
}

function trackUri(track: any) {
  return track?.info?.uri ?? track?.info?.identifier ?? '';
}

export function trackFromPlayer(track: any): StoredTrack | null {
  const uri = trackUri(track);
  if (!uri) return null;

  return {
    trackUri: uri,
    title: track.info?.title ?? 'Unknown',
    author: track.info?.author ?? 'Unknown',
    artworkUrl: track.info?.artworkUrl ?? track.info?.thumbnail ?? null,
  };
}

export async function listUserPlaylists(userId: string): Promise<PlaylistSummary[]> {
  const rows = await db
    .select({
      id: musicPlaylists.id,
      name: musicPlaylists.name,
      updatedAt: musicPlaylists.updatedAt,
      trackCount: count(musicPlaylistTracks.id),
    })
    .from(musicPlaylists)
    .leftJoin(musicPlaylistTracks, eq(musicPlaylistTracks.playlistId, musicPlaylists.id))
    .where(eq(musicPlaylists.userId, userId))
    .groupBy(musicPlaylists.id)
    .orderBy(asc(musicPlaylists.name));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    updatedAt: row.updatedAt,
    trackCount: Number(row.trackCount),
  }));
}

export async function getPlaylistByName(userId: string, rawName: string) {
  const name = normalizePlaylistName(rawName);
  if (!name) return null;

  const [row] = await db
    .select()
    .from(musicPlaylists)
    .where(
      and(
        eq(musicPlaylists.userId, userId),
        sql`lower(${musicPlaylists.name}) = lower(${name})`,
      ),
    )
    .limit(1);

  return row ?? null;
}

export async function getPlaylistTracks(playlistId: string): Promise<PlaylistTrackRow[]> {
  return db
    .select({
      id: musicPlaylistTracks.id,
      position: musicPlaylistTracks.position,
      trackUri: musicPlaylistTracks.trackUri,
      title: musicPlaylistTracks.title,
      author: musicPlaylistTracks.author,
      artworkUrl: musicPlaylistTracks.artworkUrl,
    })
    .from(musicPlaylistTracks)
    .where(eq(musicPlaylistTracks.playlistId, playlistId))
    .orderBy(asc(musicPlaylistTracks.position));
}

export async function createUserPlaylist(userId: string, rawName: string) {
  const name = normalizePlaylistName(rawName);

  if (!name) return { ok: false as const, reason: 'invalid_name' as const };
  if (name.length > 32) return { ok: false as const, reason: 'name_too_long' as const };

  const existing = await listUserPlaylists(userId);
  if (existing.length >= MAX_PLAYLISTS_PER_USER) {
    return { ok: false as const, reason: 'limit_reached' as const };
  }

  const duplicate = await getPlaylistByName(userId, name);
  if (duplicate) return { ok: false as const, reason: 'exists' as const };

  const now = new Date().toISOString();
  const [row] = await db
    .insert(musicPlaylists)
    .values({ userId, name, updatedAt: now })
    .returning();

  return { ok: true as const, playlist: row };
}

export async function deleteUserPlaylist(userId: string, rawName: string) {
  const playlist = await getPlaylistByName(userId, rawName);
  if (!playlist) return { ok: false as const, reason: 'not_found' as const };

  await db.delete(musicPlaylistTracks).where(eq(musicPlaylistTracks.playlistId, playlist.id));
  await db.delete(musicPlaylists).where(eq(musicPlaylists.id, playlist.id));

  return { ok: true as const, name: playlist.name };
}

export async function addTrackToUserPlaylist(
  userId: string,
  rawName: string,
  track: StoredTrack,
) {
  const playlist = await getPlaylistByName(userId, rawName);
  if (!playlist) return { ok: false as const, reason: 'not_found' as const };

  const tracks = await getPlaylistTracks(playlist.id);
  if (tracks.length >= MAX_TRACKS_PER_PLAYLIST) {
    return { ok: false as const, reason: 'track_limit' as const };
  }

  if (tracks.some((row) => row.trackUri === track.trackUri)) {
    return { ok: false as const, reason: 'duplicate' as const };
  }

  const position = tracks.length;
  await db.insert(musicPlaylistTracks).values({
    playlistId: playlist.id,
    position,
    trackUri: track.trackUri,
    title: track.title,
    author: track.author,
    artworkUrl: track.artworkUrl,
  });

  await db
    .update(musicPlaylists)
    .set({ updatedAt: new Date().toISOString() })
    .where(eq(musicPlaylists.id, playlist.id));

  return { ok: true as const, playlistName: playlist.name, position: position + 1 };
}

export async function addTrackToPlaylistById(
  userId: string,
  playlistId: string,
  track: StoredTrack,
) {
  const [playlist] = await db
    .select()
    .from(musicPlaylists)
    .where(and(eq(musicPlaylists.id, playlistId), eq(musicPlaylists.userId, userId)))
    .limit(1);

  if (!playlist) return { ok: false as const, reason: 'not_found' as const };

  return addTrackToUserPlaylist(userId, playlist.name, track);
}

export async function removeTrackFromPlaylist(
  userId: string,
  rawName: string,
  position: number,
) {
  const playlist = await getPlaylistByName(userId, rawName);
  if (!playlist) return { ok: false as const, reason: 'not_found' as const };

  const tracks = await getPlaylistTracks(playlist.id);
  const index = position - 1;
  const target = tracks[index];
  if (!target) return { ok: false as const, reason: 'invalid_position' as const };

  await db.delete(musicPlaylistTracks).where(eq(musicPlaylistTracks.id, target.id));

  const remaining = tracks.filter((row) => row.id !== target.id);
  for (let i = 0; i < remaining.length; i++) {
    await db
      .update(musicPlaylistTracks)
      .set({ position: i })
      .where(eq(musicPlaylistTracks.id, remaining[i]!.id));
  }

  await db
    .update(musicPlaylists)
    .set({ updatedAt: new Date().toISOString() })
    .where(eq(musicPlaylists.id, playlist.id));

  return { ok: true as const, title: target.title };
}
