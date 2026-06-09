import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { antinuke, antinukeProtections } from '@/db/schema';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';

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
export async function setAntinukeState(guildId: string, enabled: boolean) {
  /**
   * ENABLE / DISABLE MAIN SYSTEM
   */
  await db
    .insert(antinuke)
    .values({
      guildId,
      enabled,
    })
    .onConflictDoUpdate({
      target: antinuke.guildId,
      set: {
        enabled,
        updatedAt: new Date().toISOString(),
      },
    });

  /**
   * ONLY INIT DEFAULTS IF ENABLING
   */
  if (!enabled) return;

  /**
   * CHECK EXISTING PROTECTIONS
   */
  const existing = await db
    .select()
    .from(antinukeProtections)
    .where(eq(antinukeProtections.guildId, guildId));

  const existingKeys = new Set(existing.map((e) => e.key));

  /**
   * INSERT MISSING ONLY
   */
  const toInsert = PROTECTIONS.filter((p) => !existingKeys.has(p.key)).map((p) => ({
    guildId,
    key: p.key,
    enabled: true,
    limit: 3,
    punishment: 'ban' as 'ban',
  }));

  if (toInsert.length > 0) {
    await db.insert(antinukeProtections).values(toInsert);
  }
}

/**
 * GET STATE
 */
export async function getAntinukeState(guildId: string) {
  await ensureAntinuke(guildId);

  const data = await db.select().from(antinuke).where(eq(antinuke.guildId, guildId)).limit(1);

  return data[0]?.enabled ?? false;
}
