import { AuditLogEvent, ChannelType } from 'discord.js';

import { logger } from '@/utils/logger';
import { processAntinukeAudit } from '@/commands/security/antinuke/utils/processAntinukeAudit';

export default async function channelUpdateHandler(oldChannel: any, newChannel: any) {
  try {
    const guild = newChannel.guild ?? oldChannel.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: 'channel',
      auditType: AuditLogEvent.ChannelUpdate,
      targetId: newChannel.id,
      logLabel: 'Channel update abuse',
      revert: async () => {
        if (oldChannel.name !== newChannel.name) {
          await newChannel.setName(oldChannel.name).catch(() => null);
        }

        const textTypes = [ChannelType.GuildText, ChannelType.GuildAnnouncement];
        if (textTypes.includes(newChannel.type) && oldChannel.topic !== newChannel.topic) {
          await newChannel.setTopic(oldChannel.topic ?? null).catch(() => null);
        }
      },
    });
  } catch (err) {
    logger.error('Antinuke channelUpdate error:', err);
  }
}
