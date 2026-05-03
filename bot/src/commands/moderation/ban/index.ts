import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { getBotProfile } from '@/utils/getBotProfile';

import { buildBanDMUI } from '@/commands/moderation/ban/ui/BanDMUI';
import { buildBanHelpUI } from '@/commands/moderation/ban/ui/HelpUI';
import { buildBanSuccessUI } from '@/commands/moderation/ban/ui/SuccessUI';
import { buildCannotBanBotUI } from '@/commands/moderation/ban/ui/CannotBanBotUI';
import { buildCannotBanDevUI } from '@/commands/moderation/ban/ui/CannotBanDevUI';
import { buildCannotBanOwnerUI } from '@/commands/moderation/ban/ui/CannotBanOwnerUI';
import { buildPermissionErrorUI } from '@/commands/moderation/ban/ui/PermissionErrorUI';
import { buildNoBanPermissionUI } from '@/commands/moderation/ban/ui/NoBanPermissionUI';
import { buildCannotSelfBanUserUI } from '@/commands/moderation/ban/ui/CannotSelfBanUserUI';

import { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('ban')
  .setDescription('Ban a user from the server')
  .addUserOption((option) => option.setName('user').setDescription('User to ban').setRequired(true))
  .addStringOption((option) => option.setName('reason').setDescription('Reason for ban'))
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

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
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);
  const canBan = authorMember.permissions.has(PermissionFlagsBits.BanMembers);

  if (!isOwner && !isAdmin && !canBan) {
    return interaction.reply({
      components: [buildNoBanPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SELF BAN PROTECTION
   */
  if (target.id === interaction.user.id) {
    return interaction.reply({
      components: [buildCannotSelfBanUserUI(interaction.user)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (target.id === interaction.client.user.id) {
    return interaction.reply({
      components: [buildCannotBanBotUI(interaction.client.user, profile)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * DEV PROTECTION
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return interaction.reply({
      components: [buildCannotBanDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * OWNER PROTECTION
   */
  if (target.id === guild.ownerId) {
    return interaction.reply({
      components: [buildCannotBanOwnerUI(target)],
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
   * BAN
   */
  await guild.members.ban(target.id, {
    reason: reason || 'No reason provided',
  });

  /**
   * DM
   */
  try {
    await target.send({
      components: [buildBanDMUI(guild, interaction.user, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Ban Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  /**
   * SUCCESS UI
   */
  return interaction.reply({
    components: [buildBanSuccessUI(target, interaction.user, reason)],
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
      components: [buildBanHelpUI(message.client, guild, message.author)],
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
  const canBan = authorMember.permissions.has(PermissionFlagsBits.BanMembers);

  if (!isOwner && !isAdmin && !canBan) {
    return message.reply({
      components: [buildNoBanPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SELF BAN PROTECTION
   */
  if (target.id === message.author.id) {
    return message.reply({
      components: [buildCannotSelfBanUserUI(message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (target.id === message.client.user.id) {
    return message.reply({
      components: [buildCannotBanBotUI(message.client.user, profile)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DEV
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return message.reply({
      components: [buildCannotBanDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * OWNER
   */
  if (target.id === guild.ownerId) {
    return message.reply({
      components: [buildCannotBanOwnerUI(target)],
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
   * BAN
   */
  await guild.members.ban(target.id, {
    reason: reason || 'No reason provided',
  });

  /**
   * DM
   */
  try {
    await target.send({
      components: [buildBanDMUI(guild, message.author, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Ban Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  /**
   * SUCCESS
   */
  return message.reply({
    components: [buildBanSuccessUI(target, message.author, reason)],
    flags: MessageFlags.IsComponentsV2,
  });
}
