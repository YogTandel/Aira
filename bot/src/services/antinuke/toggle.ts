import { db } from '@/db';
import { and, eq } from 'drizzle-orm';
import { antinukeProtections } from '@/db/schema';
import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/CategoryUI';

export async function toggleCategory(interaction: any, key: string) {
  const guildId = interaction.guild.id;

  const data = await db
    .select()
    .from(antinukeProtections)
    .where(and(eq(antinukeProtections.guildId, guildId), eq(antinukeProtections.key, key)))
    .limit(1);

  const current = data[0]?.enabled ?? true;

  await db
    .insert(antinukeProtections)
    .values({
      guildId,
      key,
      enabled: !current,
    })
    .onConflictDoUpdate({
      target: [antinukeProtections.guildId, antinukeProtections.key],
      set: {
        enabled: !current,
        updatedAt: new Date().toISOString(),
      },
    });

  const ui = await buildAntinukeCategoryUI(interaction.client, interaction.user, guildId, key);

  await interaction.deferUpdate();
  return interaction.editReply(ui);
}
