import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { buildAntinukeSetupUI } from '@/commands/security/antinuke/ui/SetupUI';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';

/**
 * ⚡ SLASH
 */
export async function execute(interaction: any) {
  try {
    if (!interaction.guild) return;

    const ui = await buildAntinukeSetupUI(
      interaction.client,
      interaction.user,
      interaction.guild.id,
    );

    await interaction.reply(ui);

    /**
     *  AUTO DISABLE UI
     */
    setTimeout(async () => {
      try {
        const disabledUI = await buildAntinukeSetupUI(
          interaction.client,
          interaction.user,
          interaction.guild.id,
          true,
        );

        await interaction.editReply(disabledUI);
      } catch {}
    }, 120000);
  } catch (err) {
    logger.error('Antinuke setup error:', err);

    if (!interaction.replied) {
      await interaction.reply(buildErrorReply('Operation Failed', 'Failed to load setup UI'));
    }
  }
}

/**
 * ⚡ PREFIX
 */
export async function executePrefix(message: any) {
  try {
    if (!message.guild) return;

    const ui = await buildAntinukeSetupUI(message.client, message.author, message.guild.id);

    const msg = await message.reply(ui);

    /**
     *  AUTO DISABLE UI
     */
    setTimeout(async () => {
      try {
        const disabledUI = await buildAntinukeSetupUI(
          message.client,
          message.author,
          message.guild.id,
          true,
        );

        await msg.edit(disabledUI);
      } catch {}
    }, 120000);
  } catch (err) {
    logger.error('Antinuke setup prefix error:', err);
    return message.reply(buildErrorReply('Operation Failed', 'Failed to load setup UI'));
  }
}
