import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildUntimeoutHelpUI } from '@/commands/moderation/untimeout/ui/HelpUI';
import { buildUntimeoutDMUI } from '@/commands/moderation/untimeout/ui/UntimeoutDMUI';
import { buildNotTimedOutUI } from '@/commands/moderation/untimeout/ui/NotTimedOutUI';
import { buildPermissionErrorUI } from '@/commands/moderation/untimeout/ui/PermissionErrorUI';
import { buildUntimeoutSuccessUI } from '@/commands/moderation/untimeout/ui/UntimeoutSuccessUI';
import { buildNoUntimeoutPermissionUI } from '@/commands/moderation/untimeout/ui/NoUntimeoutPermissionUI';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('untimeout')
  .setDescription('Remove timeout from a member')
  .addUserOption((option) =>
    option.setName('user').setDescription('User to remove timeout from').setRequired(true),
  )
  .addStringOption((option) =>
    option.setName('reason').setDescription('Reason for removing timeout').setRequired(false),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');

  const guild = interaction.guild;
  const member = await guild.members.fetch(target.id).catch(() => null);
  const authorMember = await guild.members.fetch(interaction.user.id);

  /**
   * ACCESS CONTROL
   */
  const isOwner = interaction.user.id === guild.ownerId;
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);
  const canTimeout = authorMember.permissions.has(PermissionFlagsBits.ModerateMembers);

  if (!isOwner && !isAdmin && !canTimeout) {
    return interaction.reply({
      components: [buildNoUntimeoutPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SELF
   */
  if (target.id === interaction.user.id) {
    return interaction.reply({
      components: [buildPermissionErrorUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * ROLE CHECK
   */
  if (member && member.roles.highest.position >= authorMember.roles.highest.position) {
    return interaction.reply({
      components: [buildPermissionErrorUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  const botMember = await guild.members.fetchMe();
  if (member && member.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({
      components: [buildPermissionErrorUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * CHECK IF TIMED OUT
   */
  if (!member || !member.communicationDisabledUntil) {
    return interaction.reply({
      components: [buildNotTimedOutUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * REMOVE TIMEOUT
   */
  await member.timeout(null, reason || 'No reason provided');

  /**
   * DM USER
   */
  try {
    await target.send({
      components: [buildUntimeoutDMUI(guild, interaction.user, reason)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch {
    logger.error(`[Untimeout] Failed to DM ${target.tag}`);
  }

  /**
   * SUCCESS RESPONSE
   */
  return interaction.reply({
    components: [buildUntimeoutSuccessUI(target, interaction.user, reason)],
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
      components: [buildUntimeoutHelpUI(message.client, guild, message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const member = await guild.members.fetch(target.id).catch(() => null);
  const authorMember = await guild.members.fetch(message.author.id);

  /**
   * ACCESS CONTROL
   */
  const isOwner = message.author.id === guild.ownerId;
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);
  const canTimeout = authorMember.permissions.has(PermissionFlagsBits.ModerateMembers);

  if (!isOwner && !isAdmin && !canTimeout) {
    return message.reply({
      components: [buildNoUntimeoutPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SELF
   */
  if (target.id === message.author.id) {
    return message.reply({
      components: [buildPermissionErrorUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ROLE CHECK
   */
  if (member && member.roles.highest.position >= authorMember.roles.highest.position) {
    return message.reply({
      components: [buildPermissionErrorUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const botMember = await guild.members.fetchMe();
  if (member && member.roles.highest.position >= botMember.roles.highest.position) {
    return message.reply({
      components: [buildPermissionErrorUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * CHECK IF TIMED OUT
   */
  if (!member || !member.communicationDisabledUntil) {
    return message.reply({
      components: [buildNotTimedOutUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * REMOVE TIMEOUT
   */
  await member.timeout(null, reason || 'No reason provided');

  /**
   * DM
   */
  try {
    await target.send({
      components: [buildUntimeoutDMUI(guild, message.author, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Untimeout] Failed to DM ${target.tag}`);
  }

  /**
   * SUCCESS
   */
  return message.reply({
    components: [buildUntimeoutSuccessUI(target, message.author, reason)],
    flags: MessageFlags.IsComponentsV2,
  });
}
