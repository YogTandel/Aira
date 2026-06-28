import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { antinukeProtections, whitelist, extraOwners } from '@/db/schema';

export async function getAntinukeSummary(guildId: string) {
  const [protections, whitelistData, owners] = await Promise.all([
    db.select().from(antinukeProtections).where(eq(antinukeProtections.guildId, guildId)),
    db.select().from(whitelist).where(eq(whitelist.guildId, guildId)),
    db.select().from(extraOwners).where(eq(extraOwners.guildId, guildId)),
  ]);

  return {
    owners: owners.length,
    protections: protections.length,
    whitelist: whitelistData.length,
  };
}
