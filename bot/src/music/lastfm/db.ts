import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { lastfmLinks } from '@/db/schema';

export type LastFmLink = typeof lastfmLinks.$inferSelect;

export async function getLastFmLink(userId: string): Promise<LastFmLink | null> {
  const rows = await db.select().from(lastfmLinks).where(eq(lastfmLinks.userId, userId)).limit(1);
  return rows[0] ?? null;
}

export async function upsertLastFmLink(input: {
  userId: string;
  username: string;
  sessionKey: string;
  enabled?: boolean;
}) {
  const now = new Date().toISOString();
  await db
    .insert(lastfmLinks)
    .values({
      userId: input.userId,
      username: input.username,
      sessionKey: input.sessionKey,
      enabled: input.enabled ?? true,
      connectedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: lastfmLinks.userId,
      set: {
        username: input.username,
        sessionKey: input.sessionKey,
        enabled: input.enabled ?? true,
        updatedAt: now,
      },
    });
}

export async function setLastFmEnabled(userId: string, enabled: boolean): Promise<boolean> {
  const existing = await getLastFmLink(userId);
  if (!existing) return false;

  await db
    .update(lastfmLinks)
    .set({ enabled, updatedAt: new Date().toISOString() })
    .where(eq(lastfmLinks.userId, userId));
  return true;
}

export async function deleteLastFmLink(userId: string): Promise<boolean> {
  const existing = await getLastFmLink(userId);
  if (!existing) return false;

  await db.delete(lastfmLinks).where(eq(lastfmLinks.userId, userId));
  return true;
}
