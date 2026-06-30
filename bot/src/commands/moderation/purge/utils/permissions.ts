import { PermissionFlagsBits } from 'discord.js';

export function canManageMessages(guild: any, member: any) {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageMessages);
  return isOwner || isAdmin || canManage;
}

export function canBotManageMessages(channel: any, guild: any) {
  const me = guild.members.me;
  if (!me) return false;
  return channel.permissionsFor(me)?.has(PermissionFlagsBits.ManageMessages) ?? false;
}
