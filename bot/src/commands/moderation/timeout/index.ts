import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { buildTimeoutHelpUI } from '@/commands/moderation/timeout/ui/HelpUI';
import { buildInvalidDurationUI } from '@/commands/moderation/timeout/ui/InvalidDurationUI';
import { buildPermissionErrorUI } from '@/commands/moderation/timeout/ui/PermissionErrorUI';
import { buildTimeoutDMUI } from '@/commands/moderation/timeout/ui/TimeoutDMUI';
import { buildCannotTimeoutDevUI } from '@/commands/moderation/timeout/ui/CannotTimeoutDevUI';
import { buildCannotTimeoutBotUI } from '@/commands/moderation/timeout/ui/CannotTimeoutBotUI';
import { buildCannotTimeoutOwnerUI } from '@/commands/moderation/timeout/ui/CannotTimeoutOwnerUI';
import { buildNoTimeoutPermissionUI } from '@/commands/moderation/timeout/ui/NoTimeoutPermissionUI';
import { buildTimeoutSuccessUI } from '@/commands/moderation/timeout/ui/TimeoutSuccessUI';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('timeout')
  .setDescription('Timeout a member')
  .addUserOption((option) =>
    option.setName('user').setDescription('User to timeout').setRequired(true),
  )
  .addStringOption((option) =>
    option.setName('duration').setDescription('Duration (e.g. 1h, 30m)').setRequired(false),
  )
  .addStringOption((option) => option.setName('reason').setDescription('Reason for timeout'))
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

/**
 * VALIDATE DURATION
 */
function isValidDuration(input: string) {
  return /^(\d+)(s|m|h|d|w|mo|y)$/.test(input);
}

/**
 * PARSE DURATION
 */
function parseDuration(input: string) {
  const match = input.match(/^(\d+)(s|m|h|d|w|mo|y)$/);
  if (!match) return null;

  const value = parseInt(match[1]);
  const unit = match[2];

  const map: any = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
    mo: 30 * 24 * 60 * 60 * 1000,
    y: 365 * 24 * 60 * 60 * 1000,
  };

  return value * map[unit];
}

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const durationInput = interaction.options.getString('duration') || '30m';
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
      components: [buildNoTimeoutPermissionUI(interaction.client, guild)],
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
   * BOT
   */
  if (target.id === interaction.client.user.id) {
    return interaction.reply({
      components: [buildCannotTimeoutBotUI(interaction.client.user)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * DEV
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return interaction.reply({
      components: [buildCannotTimeoutDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * OWNER
   */
  if (target.id === guild.ownerId) {
    return interaction.reply({
      components: [buildCannotTimeoutOwnerUI(target)],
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
   * VALIDATE DURATION
   */
  if (!isValidDuration(durationInput)) {
    return interaction.reply({
      components: [buildInvalidDurationUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const durationMs = parseDuration(durationInput);

  if (!durationMs) {
    return interaction.reply({
      components: [buildInvalidDurationUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * DISCORD LIMIT (28 days)
   */
  if (durationMs > 28 * 24 * 60 * 60 * 1000) {
    return interaction.reply({
      content: 'Timeout cannot exceed 28 days.',
      flags: MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  const expiresAt = Math.floor(Date.now() / 1000 + durationMs / 1000);

  /**
   * APPLY TIMEOUT
   */
  await member.timeout(durationMs, reason || 'No reason provided');

  /**
   * DM USER
   */
  try {
    await target.send({
      components: [buildTimeoutDMUI(guild, interaction.user, durationInput, expiresAt, reason)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch {
    logger.error(`[Timeout] Failed to DM ${target.tag}`);
  }

  /**
   * SUCCESS RESPONSE
   */
  return interaction.reply({
    components: [buildTimeoutSuccessUI(target, durationInput, expiresAt, interaction.user, reason)],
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

  const durationInput = args[1] || '30m';
  const reason = args.slice(2).join(' ');

  if (!target) {
    return message.reply({
      components: [buildTimeoutHelpUI(message.client, guild, message.author)],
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
      components: [buildNoTimeoutPermissionUI(message.client, guild)],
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
   * BOT
   */
  if (target.id === message.client.user.id) {
    return message.reply({
      components: [buildCannotTimeoutBotUI(message.client.user)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DEV
   */
  if (env.DEVS_IDS.includes(target.id)) {
    return message.reply({
      components: [buildCannotTimeoutDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * OWNER
   */
  if (target.id === guild.ownerId) {
    return message.reply({
      components: [buildCannotTimeoutOwnerUI(target)],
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
   * VALIDATE DURATION
   */
  if (!isValidDuration(durationInput)) {
    return message.reply({
      components: [buildInvalidDurationUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const durationMs = parseDuration(durationInput);

  if (!durationMs) {
    return message.reply({
      components: [buildInvalidDurationUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * APPLY TIMEOUT
   */
  await member.timeout(durationMs, reason || 'No reason provided');

  const expiresAt = Math.floor(Date.now() / 1000 + durationMs / 1000);

  /**
   * DM
   */
  try {
    await target.send({
      components: [buildTimeoutDMUI(guild, message.author, durationInput, expiresAt, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Timeout] Failed to DM ${target.tag}`);
  }

  /**
   * SUCCESS
   */
  return message.reply({
    components: [buildTimeoutSuccessUI(target, durationInput, expiresAt, message.author, reason)],
    flags: MessageFlags.IsComponentsV2,
  });
}
