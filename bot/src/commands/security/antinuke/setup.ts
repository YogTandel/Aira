import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { buildAntinukeSetupUI } from '@/commands/security/antinuke/ui/buildAntinukeSetupUI';

/**
 * ⚡ SLASH
 */
export async function execute(interaction: any) {
  try {
    const ui = buildAntinukeSetupUI(interaction.client, interaction.user);

    await interaction.reply({
      ...ui,
    });

    setTimeout(async () => {
      try {
        const disabledUI = buildAntinukeSetupUI(interaction.client, interaction.user, true);

        await interaction.editReply({
          ...disabledUI,
        });
      } catch {}
    }, 120000);
  } catch (err) {
    logger.error('Antinuke setup error:', err);

    if (!interaction.replied) {
      await interaction.reply({
        content: `${icons.cross} Failed to load setup UI`,
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}

/**
 * ⚡ PREFIX
 */
export async function executePrefix(message: any) {
  try {
    const ui = buildAntinukeSetupUI(message.client, message.author);

    const msg = await message.reply({
      ...ui,
    });

    setTimeout(async () => {
      try {
        const disabledUI = buildAntinukeSetupUI(message.client, message.author, true);

        await msg.edit({
          ...disabledUI,
        });
      } catch {}
    }, 120000);
  } catch (err) {
    logger.error('Antinuke setup prefix error:', err);
    return message.reply(`${icons.cross} Failed to load setup UI`);
  }
}
