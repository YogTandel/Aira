import { GuildMember, PermissionFlagsBits } from 'discord.js';

export function canManageTickets(member: GuildMember) {
  if (member.guild.ownerId === member.id) return true;
  return (
    member.permissions.has(PermissionFlagsBits.ManageGuild) ||
    member.permissions.has(PermissionFlagsBits.Administrator)
  );
}
