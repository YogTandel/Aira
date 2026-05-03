import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { getBotProfile } from '@/utils/getBotProfile';
import { buildKickHelpUI } from '@/commands/moderation/kick/ui/HelpUI';
import { buildkickDMUI } from '@/commands/moderation/kick/ui/KickDMUI';
import { buildKickSuccessUI } from '@/commands/moderation/kick/ui/SuccessUI';
import { buildCannotKickDevUI } from '@/commands/moderation/kick/ui/CannotKickDevUI';
import { buildCannotKickBotUI } from '@/commands/moderation/kick/ui/CannotKickBotUI';
import { buildPermissionErrorUI } from '@/commands/moderation/kick/ui/PermissionErrorUI';
import { buildCannotKickOwnerUI } from '@/commands/moderation/kick/ui/CannotKickOwnerUI';
import { buildNoKickPermissionUI } from '@/commands/moderation/kick/ui/NoKickPermissionUI';
import { buildCannotSelfKickUserUI } from '@/commands/moderation/kick/ui/CannotSelfKickUserUI';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('kick')
  .setDescription('Kick a member from the server')
  .addUserOption((option) => option.setName('user').setDescription('Kick a user').setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for kick'))
  .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers);

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');

  const guild = interaction.guild;
  const member = await guild.members.fetch(target.id).catch(() => null);
  const authorMember = await guild.members.fetch(interaction.user.id);
  const profile = await getBotProfile(interaction.guildId);

  /**
   * ACCESS CONTROL (MAIN LOGIC)
   */
  const isOwner = interaction.user.id === guild.ownerId;
  const canKick = authorMember.permissions.has(PermissionFlagsBits.KickMembers);
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);

  if (!isOwner && !isAdmin && !canKick) {
    return interaction.reply({
      components: [buildNoKickPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SELF KICK PROTECTION
   */
  if (target.id === interaction.user.id) {
    return interaction.reply({
      components: [buildCannotSelfKickUserUI(interaction.user)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (target.id === interaction.client.user.id) {
    return interaction.reply({
      components: [buildCannotKickBotUI(interaction.client.user, profile)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * DEV PROTECTION
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return interaction.reply({
      components: [buildCannotKickDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * OWNER PROTECTION
   */
  if (target.id === guild.ownerId) {
    return interaction.reply({
      components: [buildCannotKickOwnerUI(target)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * ROLE HIERARCHY
   */
  if (member && member.roles.highest.position >= authorMember.roles.highest.position) {
    return interaction.reply({
      components: [buildPermissionErrorUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * ROLE HIERARCHY
   */
  const botMember = await guild.members.fetchMe();
  if (member && member.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({
      components: [buildPermissionErrorUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * KICK
   */
  await guild.members.kick(target.id, {
    reason: reason || 'No reason provided',
  });

  /**
   * DM
   */
  try {
    await target.send({
      components: [buildkickDMUI(guild, interaction.user, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Kick Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  /**
   * SUCCESS UI
   */
  return interaction.reply({
    components: [buildKickSuccessUI(target, interaction.user, reason)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const profile = await getBotProfile(message.guildId);

  const target =
    message.mentions.users.first() ||
    (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);

  const reason = args.slice(1).join(' ');

  if (!target) {
    return message.reply({
      components: [buildKickHelpUI(message.client, guild, message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const member = await guild.members.fetch(target.id).catch(() => null);
  const authorMember = await guild.members.fetch(message.author.id);

  /**
   * ACCESS CONTROL
   */
  const isOwner = message.author.id === guild.ownerId;
  const canKick = authorMember.permissions.has(PermissionFlagsBits.KickMembers);
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);

  if (!isOwner && !isAdmin && !canKick) {
    return message.reply({
      components: [buildNoKickPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SELF KICK PROTECTION
   */
  if (target.id === message.author.id) {
    return message.reply({
      components: [buildCannotSelfKickUserUI(message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (target.id === message.client.user.id) {
    return message.reply({
      components: [buildCannotKickBotUI(message.client.user, profile)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DEV
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return message.reply({
      components: [buildCannotKickDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * OWNER
   */
  if (target.id === guild.ownerId) {
    return message.reply({
      components: [buildCannotKickOwnerUI(target)],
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

  /**
   * ROLE CHECK
   */
  const botMember = await guild.members.fetchMe();
  if (member && member.roles.highest.position >= botMember.roles.highest.position) {
    return message.reply({
      components: [buildPermissionErrorUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * KICK
   */
  await guild.members.kick(target.id, {
    reason: reason || 'No reason provided',
  });

  /**
   * DM
   */
  try {
    await target.send({
      components: [buildkickDMUI(guild, message.author, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Kick Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  /**
   * SUCCESS
   */
  return message.reply({
    components: [buildKickSuccessUI(target, message.author, reason)],
    flags: MessageFlags.IsComponentsV2,
  });
}
