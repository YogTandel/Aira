import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { buildBanDMUI } from '@/commands/moderation/ban/ui/BanDMUI';
import { buildBanHelpUI } from '@/commands/moderation/ban/ui/HelpUI';
import { buildBanSuccessUI } from '@/commands/moderation/ban/ui/SuccessUI';
import { buildCannotBanDevUI } from '@/commands/moderation/ban/ui/CannotBanDevUI';
import { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { buildCannotBanOwnerUI } from '@/commands/moderation/ban/ui/CannotBanOwnerUI';
import { buildPermissionErrorUI } from '@/commands/moderation/ban/ui/PermissionErrorUI';

/**
 * COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('ban')
  .setDescription('Ban a user from the server')
  .addUserOption((option) => option.setName('user').setDescription('User to ban').setRequired(true))
  .addStringOption((option) =>
    option.setName('reason').setDescription('Reason for ban').setRequired(false),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');

  // No user → show help UI
  if (!target) {
    return interaction.reply({
      components: [buildBanHelpUI(interaction.client, interaction.guild, interaction.user)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const guild = interaction.guild;
  const member = await guild.members.fetch(target.id).catch(() => null);
  const authorMember = await guild.members.fetch(interaction.user.id);

  // Dev protection
  if (env.DEVS_IDS.includes(target.id)) {
    return interaction.reply({
      components: [buildCannotBanDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Owner protection
  if (target.id === guild.ownerId) {
    return interaction.reply({
      components: [buildCannotBanOwnerUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Role hierarchy (user)
  if (member && member.roles.highest.position >= authorMember.roles.highest.position) {
    return interaction.reply({
      components: [buildPermissionErrorUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Role hierarchy (bot)
  const botMember = await guild.members.fetchMe();
  if (member && member.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({
      components: [buildPermissionErrorUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Ban
  await guild.members.ban(target.id, {
    reason: reason || 'No reason provided',
  });

  // DM user before ban
  try {
    await target.send({
      components: [buildBanDMUI(guild, interaction.user, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Ban Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  // Success UI
  return interaction.reply({
    components: [buildBanSuccessUI(target, interaction.user, reason)],
    flags: MessageFlags.IsComponentsV2,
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

  // No user
  if (!target) {
    return message.reply({
      components: [buildBanHelpUI(message.client, guild, message.author)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const member = await guild.members.fetch(target.id).catch(() => null);
  const authorMember = await guild.members.fetch(message.author.id);

  // Dev
  if (env.DEVS_IDS.includes(target.id)) {
    return message.reply({
      components: [buildCannotBanDevUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Owner
  if (target.id === guild.ownerId) {
    return message.reply({
      components: [buildCannotBanOwnerUI(target)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Role check (user)
  if (member && member.roles.highest.position >= authorMember.roles.highest.position) {
    return message.reply({
      components: [buildPermissionErrorUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Role check (bot)
  const botMember = await guild.members.fetchMe();
  if (member && member.roles.highest.position >= botMember.roles.highest.position) {
    return message.reply({
      components: [buildPermissionErrorUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Ban
  await guild.members.ban(target.id, {
    reason: reason || 'No reason provided',
  });

  // DM
  try {
    await target.send({
      components: [buildBanDMUI(guild, message.author, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    logger.error(`[Ban Command] Failed to send DM to ${target.tag} (${target.id})`);
  }

  // Success
  return message.reply({
    components: [buildBanSuccessUI(target, message.author, reason)],
    flags: MessageFlags.IsComponentsV2,
  });
}
