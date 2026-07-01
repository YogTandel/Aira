import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';

export default async function mentionHandler(message: any) {
  try {
    if (!message.guild) return;

    if (message.mentions.everyone || message.mentions.roles.size > 5) {
      const user = message.author;

      const count = await trackAction(message.guild.id, user.id, 'mention');
      const config = await handleAntinuke(message.guild, user, 'mention');
      if (!config) return;

      if (count >= config.limit && config.limit !== 0) {
        await applyPunishment(message.guild, user.id, config.punishment);
        logger.info(`🚨 Mention spam → ${user.tag}`);
      }
    }
  } catch (err) {
    logger.error('Antinuke mention error:', err);
  }
}
