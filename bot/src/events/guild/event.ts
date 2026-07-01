import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';

export default async function eventHandler(oldEvent: any, newEvent: any) {
  try {
    const guild = newEvent.guild;

    const logs = await guild.fetchAuditLogs({
      limit: 1,
      type: 100, // scheduled event create/update/delete
    });

    const user = logs.entries.first()?.executor;
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'event');

    const config = await handleAntinuke(guild, user, 'event');
    if (!config) return;

    if (config.limit !== 0 && count >= config.limit) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Event abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke event error:', err);
  }
}
