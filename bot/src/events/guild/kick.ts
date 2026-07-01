import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';

export default async function kickHandler(member: any) {
  try {
    const guild = member.guild;

    /**
     * AUDIT LOG → MEMBER_KICK
     */
    const logs = await guild.fetchAuditLogs({
      limit: 1,
      type: 20,
    });

    const entry = logs.entries.first();
    if (!entry) return;

    const user = entry.executor;
    if (!user) return;

    /**
     * TRACK
     */
    const count = await trackAction(guild.id, user.id, 'kick');

    /**
     * CONFIG
     */
    const config = await handleAntinuke(guild, user, 'kick');
    if (!config) return;

    if (config.limit !== 0 && count >= config.limit) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Kick abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke kick error:', err);
  }
}
