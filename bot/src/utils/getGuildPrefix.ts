import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { guildPrefixes } from '@/db/schema';
import { env } from '@/config/env';

/**
 * Get the custom prefix for a guild, or fall back to `env.PREFIX`.
 * Results are not cached — each call queries the DB.
 */
export async function getGuildPrefix(guildId: string): Promise<string> {
  try {
    const [row] = await db.select().from(guildPrefixes).where(eq(guildPrefixes.guildId, guildId));
    if (row?.prefix) return row.prefix;
  } catch {
    // DB error — fall through to default
  }
  return env.PREFIX;
}
