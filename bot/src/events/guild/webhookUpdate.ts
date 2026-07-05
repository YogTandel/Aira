import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';
import { shouldPunishForCount } from '@/commands/security/antinuke/utils/antinukeLimit';

export default async function webhookUpdateHandler(channel: any) {
  try {
    const guild = channel.guild;

    const user = await fetchAuditLogExecutor(guild, AuditLogEvent.WebhookCreate, {
      targetId: channel.id,
    });
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'webhook');
    const config = await handleAntinuke(guild, user, 'webhook');
    if (!config) return;

    if (shouldPunishForCount(config, count)) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Webhook abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke webhook error:', err);
  }
}
