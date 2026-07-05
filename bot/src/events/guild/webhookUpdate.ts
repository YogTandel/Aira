import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';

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

    if (count >= config.limit && config.limit !== 0) {
      await applyPunishment(guild, user.id, config.punishment);
      logger.info(`🚨 Webhook abuse → ${user.tag}`);
    }
  } catch (err) {
    logger.error('Antinuke webhook error:', err);
  }
}
