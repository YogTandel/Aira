import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';

export default async function pruneHandler(guild: any) {
  try {
    /**
     * MEMBER_PRUNE
     */
    const logs = await guild.fetchAuditLogs({
      limit: 1,
      type: 21,
    });

    const entry = logs.entries.first();
    if (!entry) return;

    const user = entry.executor;
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'prune');

    const config = await handleAntinuke(guild, user, 'prune');
    if (!config) return;

    if (config.limit !== 0 && count >= config.limit) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Prune abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke prune error:', err);
  }
}
