import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { processAntinukeAudit } from '@/commands/security/antinuke/utils/processAntinukeAudit';

export default async function channelCreateHandler(channel: any) {
  try {
    const guild = channel.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: 'channel',
      auditType: AuditLogEvent.ChannelCreate,
      targetId: channel.id,
      logLabel: 'Channel create abuse',
      revert: async () => {
        await channel.delete().catch(() => null);
      },
    });
  } catch (err) {
    logger.error('Antinuke channelCreate error:', err);
  }
}
