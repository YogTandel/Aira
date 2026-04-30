import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/CategoryUI';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';

export async function handleAntinukeCategory(interaction: any, key: string) {
  try {
    const ui = await buildAntinukeCategoryUI(
      interaction.client,
      interaction.user,
      interaction.guild.id,
      key,
    );

    if (!ui) {
      return interaction.reply(buildErrorReply('Invalid Input', 'This category could not be found'));
    }

    await interaction.update(ui);
  } catch (err) {
    logger.error('Antinuke category error', err);
  }
}
