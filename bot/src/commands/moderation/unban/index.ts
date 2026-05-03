import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { buildUnbanHelpUI } from '@/commands/moderation/unban/ui/HelpUI';
import { buildUnbanSuccessUI } from '@/commands/moderation/unban/ui/SuccessUI';
import { buildUserNotBannedUI } from '@/commands/moderation/unban/ui/UserNotBannedUI';
import { buildNoUnbanPermissionUI } from '@/commands/moderation/unban/ui/NoUnbanPermissionUI';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('unban')
  .setDescription('Unban a member')
  .addUserOption((option) =>
    option.setName('user').setDescription('User to unban').setRequired(true),
  )
  .addStringOption((option) => option.setName('reason').setDescription('Reason for unban'))
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');

  const guild = interaction.guild;
  const authorMember = await guild.members.fetch(interaction.user.id);

  /**
   * ACCESS CONTROL (MAIN LOGIC)
   */
  const isOwner = interaction.user.id === guild.ownerId;
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);
  const canBan = authorMember.permissions.has(PermissionFlagsBits.BanMembers);
  if (!isOwner && !isAdmin && !canBan) {
    return interaction.reply({
      components: [buildNoUnbanPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * UNBAN
   */
  try {
    await guild.members.unban(target.id, {
      reason: reason || 'No reason provided',
    });
  } catch (err: any) {
    if (err.code === 10026) {
      return interaction.reply({
        components: [buildUserNotBannedUI(interaction.client, guild, target)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    throw err;
  }

  /**
   * SUCCESS UI
   */
  return interaction.reply({
    components: [buildUnbanSuccessUI(target, interaction.user, reason)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;

  const target =
    message.mentions.users.first() ||
    (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);

  const reason = args.slice(1).join(' ');

  if (!target) {
    return message.reply({
      components: [buildUnbanHelpUI(message.client, guild, message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const authorMember = await guild.members.fetch(message.author.id);

  /**
   * ACCESS CONTROL
   */
  const isOwner = message.author.id === guild.ownerId;
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);
  const canBan = authorMember.permissions.has(PermissionFlagsBits.BanMembers);

  if (!isOwner && !isAdmin && !canBan) {
    return message.reply({
      components: [buildNoUnbanPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * UNBAN
   */
  try {
    await guild.members.unban(target.id, {
      reason: reason || 'No reason provided',
    });
  } catch (err: any) {
    if (err.code === 10026) {
      return message.reply({
        components: [buildUserNotBannedUI(message.client, guild, target)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    throw err;
  }

  /**
   * SUCCESS
   */
  return message.reply({
    components: [buildUnbanSuccessUI(target, message.author, reason)],
    flags: MessageFlags.IsComponentsV2,
  });
}
