import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { sendErrorLog, sendSuccessLog } from '@/utils/webhookLogger';
import { buildAntinukeToggleUI } from '@/commands/security/antinuke/ui/ToggleUI';
import { setAntinukeState } from '@/commands/security/antinuke/services/antinukeService';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';

export async function execute(interaction: any) {
  try {
    const guildId = interaction.guild.id;

    await setAntinukeState(guildId, false);

    await interaction.reply(buildAntinukeToggleUI(interaction.user, false));

    await sendSuccessLog({
      command: 'antinuke disable',
      user: interaction.user,
      guild: interaction.guild,
      channel: interaction.channel,
      client: interaction.client,
    });
  } catch (err) {
    await sendErrorLog(err, 'antinuke disable', interaction.client);
    logger.error(`Failed to disable antinuke in guild ${interaction.guild.id} (slash): ${err}`);
    return interaction.reply(buildErrorReply('Operation Failed', 'Failed to disable antinuke'));
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  try {
    const guildId = message.guild.id;

    await setAntinukeState(guildId, false);

    await message.reply(buildAntinukeToggleUI(message.author, false));

    await sendSuccessLog({
      command: 'antinuke disable',
      user: message.author,
      guild: message.guild,
      channel: message.channel,
      client: message.client,
    });
  } catch (err) {
    await sendErrorLog(err, 'antinuke disable (prefix)', message.client);
    logger.error(`Failed to disable antinuke in guild ${message.guild.id} (prefix): ${err}`);
    return message.reply(buildErrorReply('Operation Failed', 'Failed to disable antinuke'));
  }
}
