import { PermissionFlagsBits } from 'discord.js';

import { isDev } from '@/commands/np/utils/isDev';

export async function canViewNpStats(guild: any, member: any, userId: string) {
  if (isDev(userId)) return true;
  if (!guild) return false;

  if (guild.ownerId === userId) return true;
  if (!member) return false;

  const botMember = await guild.members.fetchMe().catch(() => null);
  if (!botMember) return false;

  if (member.roles.highest.position <= botMember.roles.highest.position) return false;

  return member.permissions.has(PermissionFlagsBits.Administrator);
}
