import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { getBotProfile } from '@/utils/getBotProfile';

import { buildWarnDMUI } from '@/commands/moderation/warn/ui/WarnDMUI';
import { buildWarnHelpUI } from '@/commands/moderation/warn/ui/HelpUI';
import { buildWarnSuccessUI } from '@/commands/moderation/warn/ui/SuccessUI';
import { buildCannotWarnBotUI } from '@/commands/moderation/warn/ui/CannotWarnBotUI';
import { buildCannotWarnDevUI } from '@/commands/moderation/warn/ui/CannotWarnDevUI';
import { buildCannotWarnOwnerUI } from '@/commands/moderation/warn/ui/CannotWarnOwnerUI';
import { buildPermissionErrorUI } from '@/commands/moderation/warn/ui/PermissionErrorUI';
import { buildNoWarnPermissionUI } from '@/commands/moderation/warn/ui/NoWarnPermissionUI';
import { buildCannotSelfWarnUserUI } from '@/commands/moderation/warn/ui/CannotSelfWarnUserUI';

import { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('Warn a user and send them a DM with the warning details')
  .addUserOption((option) =>
    option.setName('user').setDescription('User to warn').setRequired(true),
  )
  .addStringOption((option) => option.setName('reason').setDescription('Reason for the warning'))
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
  const profile = await getBotProfile(interaction.guildId);

  /**
   * ACCESS CONTROL (MAIN LOGIC)
   */
  const isOwner = interaction.user.id === guild.ownerId;
  const isAdmin = authorMember.permissions.has(PermissionFlagsBits.Administrator);
  const canWarn = authorMember.permissions.has(PermissionFlagsBits.ModerateMembers);

  if (!isOwner && !isAdmin && !canWarn) {
    return interaction.reply({
      components: [buildNoWarnPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SELF WARN PROTECTION
   */
  if (target.id === interaction.user.id) {
    return interaction.reply({
      components: [buildCannotSelfWarnUserUI(interaction.user)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (target.id === interaction.client.user.id) {
    return interaction.reply({
      components: [buildCannotWarnBotUI(interaction.client.user, profile)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * DEV PROTECTION
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return interaction.reply({
      components: [buildCannotWarnDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * OWNER PROTECTION
   */
  if (target.id === guild.ownerId) {
    return interaction.reply({
      components: [buildCannotWarnOwnerUI(target)],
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
   * ROLE HIERARCHY (BOT)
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
   * DM THE WARNED USER
   */
  try {
    await target.send({
      components: [buildWarnDMUI(guild, interaction.user, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Warn Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  /**
   * LOG THE WARNING
   */
  logger.info(
    `[Warn] ${interaction.user.tag} warned ${target.tag} in ${guild.name} (${guild.id}) | Reason: ${reason || 'No reason provided'}`,
  );

  /**
   * SUCCESS UI
   */
  return interaction.reply({
    components: [buildWarnSuccessUI(target, interaction.user, reason)],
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
      components: [buildWarnHelpUI(message.client, guild, message.author)],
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
  const canWarn = authorMember.permissions.has(PermissionFlagsBits.ModerateMembers);

  if (!isOwner && !isAdmin && !canWarn) {
    return message.reply({
      components: [buildNoWarnPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SELF WARN PROTECTION
   */
  if (target.id === message.author.id) {
    return message.reply({
      components: [buildCannotSelfWarnUserUI(message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (target.id === message.client.user.id) {
    return message.reply({
      components: [buildCannotWarnBotUI(message.client.user, profile)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DEV
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return message.reply({
      components: [buildCannotWarnDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * OWNER
   */
  if (target.id === guild.ownerId) {
    return message.reply({
      components: [buildCannotWarnOwnerUI(target)],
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
   * ROLE CHECK (BOT)
   */
  const botMember = await guild.members.fetchMe();
  if (member && member.roles.highest.position >= botMember.roles.highest.position) {
    return message.reply({
      components: [buildPermissionErrorUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DM THE WARNED USER
   */
  try {
    await target.send({
      components: [buildWarnDMUI(guild, message.author, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Warn Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  /**
   * LOG THE WARNING
   */
  logger.info(
    `[Warn] ${message.author.tag} warned ${target.tag} in ${guild.name} (${guild.id}) | Reason: ${reason || 'No reason provided'}`,
  );

  /**
   * SUCCESS
   */
  return message.reply({
    components: [buildWarnSuccessUI(target, message.author, reason)],
    flags: MessageFlags.IsComponentsV2,
  });
}
