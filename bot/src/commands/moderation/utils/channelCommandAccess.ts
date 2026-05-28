import { MessageFlags, PermissionFlagsBits } from 'discord.js';
import { buildBotHierarchyUI } from '@/commands/moderation/shared/ui/BotHierarchyUI';
import { buildBotManageChannelsPermissionUI } from '@/commands/moderation/shared/ui/BotManageChannelsPermissionUI';
import { buildNoManageChannelsPermissionUI } from '@/commands/moderation/shared/ui/NoManageChannelsPermissionUI';

export async function checkChannelModerationAccess({
  guild,
  channel,
  client,
  userId,
}: {
  guild: any;
  channel?: any;
  client: any;
  userId: string;
}) {
  const authorMember = await guild.members.fetch(userId).catch(() => null);
  const botMember = await guild.members.fetchMe().catch(() => null);

  if (!authorMember || !botMember) {
    return {
      allowed: false,
      components: [buildNoManageChannelsPermissionUI(client, guild)],
    };
  }

  const isOwner = userId === guild.ownerId;
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);
  const canManageChannels = authorMember.permissions.has(PermissionFlagsBits.ManageChannels);

  if (!isOwner && !isAdmin && !canManageChannels) {
    return {
      allowed: false,
      components: [buildNoManageChannelsPermissionUI(client, guild)],
    };
  }

  const botCanManageChannels = channel?.permissionsFor
    ? channel.permissionsFor(botMember)?.has(PermissionFlagsBits.ManageChannels)
    : botMember.permissions.has(PermissionFlagsBits.ManageChannels);

  if (!botCanManageChannels) {
    return {
      allowed: false,
      components: [buildBotManageChannelsPermissionUI(client, guild)],
    };
  }

  if (!isOwner && !isAdmin && botMember.roles.highest.position <= authorMember.roles.highest.position) {
    return {
      allowed: false,
      components: [buildBotHierarchyUI(client, guild)],
    };
  }

  return { allowed: true, components: [] };
}

export async function replyChannelModerationAccessError(source: any, access: any) {
  if (access.allowed) return false;

  await source.reply({
    components: access.components,
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });

  return true;
}
