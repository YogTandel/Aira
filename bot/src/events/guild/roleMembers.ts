import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';

export default async function roleMembersHandler(oldMember: any, newMember: any) {
  try {
    const guild = newMember.guild;

    const user = await fetchAuditLogExecutor(guild, AuditLogEvent.MemberRoleUpdate, {
      targetId: newMember.id,
    });
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'role_members');
    const config = await handleAntinuke(guild, user, 'role_members');
    if (!config) return;

    if (count >= config.limit && config.limit !== 0) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Role assign abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke roleMembers error:', err);
  }
}
