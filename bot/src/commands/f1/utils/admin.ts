import { GuildMember, PermissionFlagsBits } from 'discord.js';

export function canManageF1Predictions(member: GuildMember) {
  if (member.guild.ownerId === member.id) return true;
  return member.permissions.has(PermissionFlagsBits.ManageGuild);
}
