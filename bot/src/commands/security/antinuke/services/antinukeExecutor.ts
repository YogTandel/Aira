import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { antinuke, antinukeProtections, extraOwners } from '@/db/schema';
import { isWhitelistedForProtection } from '@/commands/security/antinuke/utils/antinukeLimit';
import { ensureProtectionSync } from '@/commands/security/antinuke/services/antinukeService';

export async function handleAntinuke(guild: any, user: any, key: string) {
  const config = await db.select().from(antinuke).where(eq(antinuke.guildId, guild.id)).limit(1);

  if (!config[0]?.enabled) return;

  await ensureProtectionSync(guild.id);

  if (user.id === guild.ownerId) return;

  const trustedOwner = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guild.id), eq(extraOwners.userId, user.id)))
    .limit(1);

  if (trustedOwner.length > 0) return;

  const protection = await db
    .select()
    .from(antinukeProtections)
    .where(and(eq(antinukeProtections.guildId, guild.id), eq(antinukeProtections.key, key)))
    .limit(1);

  const data = protection[0];
  if (!data || data.enabled === false) return;

  if (await isWhitelistedForProtection(guild, user.id, key)) return;

  return data;
}
