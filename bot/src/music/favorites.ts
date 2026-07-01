import { and, eq } from 'drizzle-orm';

import { db } from '@/db';
import { musicFavorites } from '@/db/schema';

export type FavoriteTrack = {
  userId: string;
  trackUri: string;
  title: string;
  author: string;
  artworkUrl: string | null;
};

function trackUri(track: any) {
  return track?.info?.uri ?? track?.info?.identifier ?? '';
}

export async function isTrackFavorited(userId: string, track: any) {
  const uri = trackUri(track);
  if (!uri) return false;

  const [row] = await db
    .select()
    .from(musicFavorites)
    .where(and(eq(musicFavorites.userId, userId), eq(musicFavorites.trackUri, uri)))
    .limit(1);

  return Boolean(row);
}

export async function toggleFavorite(userId: string, track: any) {
  const uri = trackUri(track);
  if (!uri) return { ok: false as const, reason: 'no_uri' as const };

  const existing = await isTrackFavorited(userId, track);
  if (existing) {
    await db
      .delete(musicFavorites)
      .where(and(eq(musicFavorites.userId, userId), eq(musicFavorites.trackUri, uri)));
    return { ok: true as const, favorited: false };
  }

  await db.insert(musicFavorites).values({
    userId,
    trackUri: uri,
    title: track.info?.title ?? 'Unknown',
    author: track.info?.author ?? 'Unknown',
    artworkUrl: track.info?.artworkUrl ?? track.info?.thumbnail ?? null,
  });

  return { ok: true as const, favorited: true };
}

export async function listUserFavorites(userId: string, limit = 25) {
  return db
    .select()
    .from(musicFavorites)
    .where(eq(musicFavorites.userId, userId))
    .limit(limit);
}
