import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';

export default async function guildUpdateHandler(oldGuild: any, newGuild: any) {
  try {
    const guild = newGuild;

    const logs = await guild.fetchAuditLogs({ limit: 1, type: 1 });
    const user = logs.entries.first()?.executor;
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'server');
    const config = await handleAntinuke(guild, user, 'server');
    if (!config) return;

    if (count >= config.limit && config.limit !== 0) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Server update abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke guildUpdate error:', err);
  }
}
