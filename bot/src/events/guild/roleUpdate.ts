import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';

export default async function roleUpdateHandler(oldRole: any, newRole: any) {
  try {
    const guild = newRole.guild;

    const logs = await guild.fetchAuditLogs({ limit: 1, type: 31 });
    const user = logs.entries.first()?.executor;
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'role');
    const config = await handleAntinuke(guild, user, 'role');
    if (!config) return;

    if (count >= config.limit && config.limit !== 0) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Role update abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke roleUpdate error:', err);
  }
}
