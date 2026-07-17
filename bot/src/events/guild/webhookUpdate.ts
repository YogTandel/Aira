import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogEntry } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';
import { shouldPunishForCount } from '@/commands/security/antinuke/utils/antinukeLimit';

export default async function webhookUpdateHandler(channel: any) {
  try {
    const guild = channel.guild;
    if (!guild) return;

    const entry = await fetchAuditLogEntry(guild, AuditLogEvent.WebhookCreate, {
      maxAgeMs: 5000,
    });

    const user = entry?.executor;
    if (!user || !('tag' in user)) return;

    const count = await trackAction(guild.id, user.id, 'webhook');
    const config = await handleAntinuke(guild, user, 'webhook');
    if (!config) return;

    if (!shouldPunishForCount(config, count)) return;

    const targetWebhook = entry.target as { id?: string } | null;
    if (targetWebhook?.id) {
      const webhooks = await channel.fetchWebhooks().catch(() => null);
      await webhooks?.get(targetWebhook.id)?.delete('Antinuke webhook protection').catch(() => null);
    }

    await applyPunishment(guild, user.id, config.punishment);
    logger.info(`🚨 Webhook abuse → ${user.tag}`);
  } catch (err) {
    logger.error('Antinuke webhook error:', err);
  }
}
