import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';

export default async function roleCreateHandler(role: any) {
  try {
    const guild = role.guild;

    const user = await fetchAuditLogExecutor(guild, AuditLogEvent.RoleCreate, {
      targetId: role.id,
    });
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'role');
    const config = await handleAntinuke(guild, user, 'role');
    if (!config) return;

    if (count >= config.limit && config.limit !== 0) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Role create abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke roleCreate error:', err);
  }
}
