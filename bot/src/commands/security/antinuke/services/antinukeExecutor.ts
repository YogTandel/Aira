import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { antinuke, antinukeProtections } from '@/db/schema';

export async function handleAntinuke(guild: any, user: any, key: string) {
  /**
   * CHECK SYSTEM ENABLED
   */
  const config = await db.select().from(antinuke).where(eq(antinuke.guildId, guild.id)).limit(1);

  if (!config[0]?.enabled) return;

  /**
   * GET PROTECTION CONFIG
   */
  const protection = await db
    .select()
    .from(antinukeProtections)
    .where(and(eq(antinukeProtections.guildId, guild.id), eq(antinukeProtections.key, key)))
    .limit(1);

  const data = protection[0];
  if (!data || data.enabled === false) return;

  return data;
}
