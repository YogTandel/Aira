import type { GuildMember, Message } from 'discord.js';

import { sendGuildLog } from '@/logger/dispatch';
import { logger } from '@/utils/logger';
import { MUTE_DURATION_MS, type PunishPubPunishment } from './constants';
import { clearUserFlags } from './settings';

export async function applyPunishPubSanction(
  message: Message,
  member: GuildMember,
  punishment: PunishPubPunishment,
): Promise<string> {
  const guild = message.guild;
  if (!guild) return 'skipped';

  let actionTaken: string = punishment;

  try {
    switch (punishment) {
      case 'ban':
        await guild.members.ban(message.author.id, { reason: 'PunishPub: advertisement threshold' });
        break;
      case 'kick':
        await guild.members.kick(message.author.id, 'PunishPub: advertisement threshold');
        break;
      case 'mute':
        if (!member.moderatable) {
          actionTaken = 'mute_skipped';
          break;
        }
        await member.timeout(MUTE_DURATION_MS, 'PunishPub: advertisement threshold');
        break;
    }
  } catch (err) {
    logger.warn(`[PunishPub] sanction failed: ${(err as Error).message}`);
    actionTaken = `${punishment}_failed`;
  }

  await clearUserFlags(guild.id, message.author.id).catch(() => {});

  await sendGuildLog(guild, 'moderation', 'PunishPub Sanction', [
    `**User:** <@${message.author.id}> (\`${message.author.tag}\`)`,
    `**Action:** \`${actionTaken}\``,
    `**Channel:** <#${message.channel.id}>`,
  ]).catch(() => {});

  return actionTaken;
}
