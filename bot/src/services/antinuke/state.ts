import { db } from '@/db';
import { antinuke } from '@/db/schema';

export async function setAntinukeState(guildId: string, enabled: boolean) {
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
}
