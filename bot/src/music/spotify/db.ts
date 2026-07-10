import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { spotifyLinks } from '@/db/schema';

export type SpotifyLink = typeof spotifyLinks.$inferSelect;

export async function getSpotifyLink(userId: string): Promise<SpotifyLink | null> {
  const rows = await db
    .select()
    .from(spotifyLinks)
    .where(eq(spotifyLinks.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function upsertSpotifyLink(input: {
  userId: string;
  spotifyUserId: string;
  displayName: string;
  avatarUrl?: string | null;
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  scope?: string | null;
}) {
  const now = new Date().toISOString();
  await db
    .insert(spotifyLinks)
    .values({
      userId: input.userId,
      spotifyUserId: input.spotifyUserId,
      displayName: input.displayName,
      avatarUrl: input.avatarUrl ?? null,
      accessToken: input.accessToken,
      refreshToken: input.refreshToken,
      expiresAt: input.expiresAt,
      scope: input.scope ?? null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: spotifyLinks.userId,
      set: {
        spotifyUserId: input.spotifyUserId,
        displayName: input.displayName,
        avatarUrl: input.avatarUrl ?? null,
        accessToken: input.accessToken,
        refreshToken: input.refreshToken,
        expiresAt: input.expiresAt,
        scope: input.scope ?? null,
        updatedAt: now,
      },
    });
}

export async function updateSpotifyTokens(
  userId: string,
  tokens: {
    accessToken: string;
    refreshToken?: string;
    expiresAt: string;
    scope?: string | null;
  },
) {
  const now = new Date().toISOString();
  await db
    .update(spotifyLinks)
    .set({
      accessToken: tokens.accessToken,
      ...(tokens.refreshToken !== undefined ? { refreshToken: tokens.refreshToken } : {}),
      expiresAt: tokens.expiresAt,
      ...(tokens.scope !== undefined ? { scope: tokens.scope } : {}),
      updatedAt: now,
    })
    .where(eq(spotifyLinks.userId, userId));
}

export async function deleteSpotifyLink(userId: string): Promise<boolean> {
  const existing = await getSpotifyLink(userId);
  if (!existing) return false;
  await db.delete(spotifyLinks).where(eq(spotifyLinks.userId, userId));
  return true;
}
