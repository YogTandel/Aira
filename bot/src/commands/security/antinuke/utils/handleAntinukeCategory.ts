import { logger } from '@/utils/logger';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/CategoryUI';

export async function handleAntinukeCategory(interaction: any, key: string) {
  try {
    const ui = await buildAntinukeCategoryUI(
      interaction.client,
      interaction.user,
      interaction.guild.id,
      key,
    );

    if (!ui) {
      return interaction.reply(
        buildErrorReply('Invalid Input', 'This category could not be found'),
      );
    }

    await interaction.update(ui);
  } catch (err) {
    logger.error('Antinuke category error', err);
  }
}
