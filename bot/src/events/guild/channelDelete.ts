import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';

export default async function channelDeleteHandler(channel: any) {
  try {
    const guild = channel.guild;

    const logs = await guild.fetchAuditLogs({ limit: 1, type: 12 });
    const user = logs.entries.first()?.executor;
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'channel');
    const config = await handleAntinuke(guild, user, 'channel');
    if (!config) return;

    if (config.limit !== 0 && count >= config.limit) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Channel delete abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke channelDelete error:', err);
  }
}
