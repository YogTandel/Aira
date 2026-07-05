import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';

export default async function eventHandler(oldEvent: any, newEvent: any) {
  try {
    const guild = newEvent.guild;

    const user = await fetchAuditLogExecutor(guild, AuditLogEvent.GuildScheduledEventCreate, {
      targetId: newEvent.id,
    });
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
