import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { sendErrorLog } from '@/utils/webhookLogger';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildAntinukeStatusUI } from '@/commands/security/antinuke/ui/StatusUI';
import { getAntinukeState } from '@/commands/security/antinuke/services/antinukeService';

export async function execute(interaction: any) {
  try {
    const guildId = interaction.guild.id;

    const enabled = await getAntinukeState(guildId);

    return interaction.reply(buildAntinukeStatusUI(interaction.user, enabled));
  } catch (err) {
    await sendErrorLog(err, 'antinuke status', interaction.client);

    logger.error(
      `Failed to fetch antinuke status in guild ${interaction.guild.id} (slash): ${err}`,
    );

    return interaction.reply(
      buildSimpleReply(`${icons.cross} Failed to fetch antinuke status`, true),
    );
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  try {
    const guildId = message.guild.id;

    const enabled = await getAntinukeState(guildId);

    return message.reply(buildAntinukeStatusUI(message.author, enabled));
  } catch (err) {
    await sendErrorLog(err, 'antinuke status (prefix)', message.client);

    logger.error(`Failed to fetch antinuke status in guild ${message.guild.id} (prefix): ${err}`);

    return message.reply(buildSimpleReply(`${icons.cross} Failed to fetch antinuke status`));
  }
}
