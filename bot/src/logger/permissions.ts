import { PermissionFlagsBits, type Guild, type GuildMember } from 'discord.js';

export function canManageLogger(guild: Guild, member: GuildMember): boolean {
  if (guild.ownerId === member.id) return true;

  const bot = guild.members.me;
  if (!bot) return false;

  if (member.roles.highest.position <= bot.roles.highest.position) return false;

  return (
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild)
  );
}

export function botCanManageLoggerSetup(guild: Guild): { ok: boolean; reason?: string } {
  const me = guild.members.me;
  if (!me) return { ok: false, reason: 'Bot member not found.' };

  const needed = [
    PermissionFlagsBits.ManageChannels,
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.EmbedLinks,
  ];

  const missing = needed.filter((p) => !me.permissions.has(p));
  if (missing.length) {
    return { ok: false, reason: 'Bot needs Manage Channels, Send Messages, and Embed Links.' };
  }

  return { ok: true };
}
