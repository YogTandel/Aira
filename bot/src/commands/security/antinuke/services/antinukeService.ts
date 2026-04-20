import { db } from '@/db';
import { antinuke } from '@/db/schema';
import { eq } from 'drizzle-orm';

/**
 * ENSURE ROW EXISTS
 */
export async function ensureAntinuke(guildId: string) {
  const existing = await db.select().from(antinuke).where(eq(antinuke.guildId, guildId)).limit(1);

  if (existing.length === 0) {
    await db.insert(antinuke).values({
      guildId,
      enabled: false,
    });
  }
}

/**
 * SET ENABLE STATE
 */
export async function setAntinukeState(guildId: string, state: boolean) {
  await ensureAntinuke(guildId);

  await db
    .update(antinuke)
    .set({
      enabled: state,
      updatedAt: new Date(),
    })
    .where(eq(antinuke.guildId, guildId));
}

/**
 * GET STATE
 */
export async function getAntinukeState(guildId: string) {
  await ensureAntinuke(guildId);

  const data = await db.select().from(antinuke).where(eq(antinuke.guildId, guildId)).limit(1);

  return data[0]?.enabled ?? false;
}
