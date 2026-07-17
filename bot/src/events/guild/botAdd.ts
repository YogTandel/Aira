import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { trackAction } from '@/commands/security/antinuke/services/antinukeCache';
import { applyPunishment } from '@/commands/security/antinuke/services/antinukePunish';
import { handleAntinuke } from '@/commands/security/antinuke/services/antinukeExecutor';
import { fetchAuditLogExecutor } from '@/commands/security/antinuke/utils/fetchAuditLogExecutor';
import { shouldPunishForCount } from '@/commands/security/antinuke/utils/antinukeLimit';

export default async function botAddHandler(member: any) {
  try {
    if (!member.user.bot) return;

    const guild = member.guild;

    const user = await fetchAuditLogExecutor(guild, AuditLogEvent.BotAdd, {
      targetId: member.id,
      maxAgeMs: 5000,
    });
    if (!user) return;

    const count = await trackAction(guild.id, user.id, 'bot_add');
    const config = await handleAntinuke(guild, user, 'bot_add');
    if (!config) return;

    if (!shouldPunishForCount(config, count)) return;

    if (!member.user.verified) {
      await guild.members.ban(member.id, { reason: 'Antinuke: unverified bot' }).catch(() => null);
    } else {
      await member.kick('Antinuke Bot Protection').catch(() => null);
    }

    await applyPunishment(guild, user.id, config.punishment);
    logger.info(`🚨 Unauthorized bot added → ${user.tag}`);
  } catch (err) {
    logger.error('Antinuke botAdd error:', err);
  }
}
