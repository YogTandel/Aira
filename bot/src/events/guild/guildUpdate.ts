import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';
import { shouldPunishForCount } from '@/commands/security/antinuke/utils/antinukeLimit';

export default async function guildUpdateHandler(oldGuild: any, newGuild: any) {
  try {
    const guild = newGuild;

    const user = await fetchAuditLogExecutor(guild, AuditLogEvent.GuildUpdate, {
      targetId: guild.id,
    });
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'server');
    const config = await handleAntinuke(guild, user, 'server');
    if (!config) return;

    if (shouldPunishForCount(config, count)) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Server update abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke guildUpdate error:', err);
  }
}
