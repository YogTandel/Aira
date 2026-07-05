import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';

export default async function banRemoveHandler(ban: any) {
  try {
    const guild = ban.guild;

    const user = await fetchAuditLogExecutor(guild, AuditLogEvent.MemberBanRemove, {
      targetId: ban.user.id,
    });
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'unban');
    const config = await handleAntinuke(guild, user, 'unban');
    if (!config) return;

    if (count >= config.limit && config.limit !== 0) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Unban abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke banRemove error:', err);
  }
}
