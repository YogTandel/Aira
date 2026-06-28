import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildVCKickHelpUI } from '@/commands/moderation/vckick/ui/HelpUI';
import { buildVCKickErrorUI } from '@/commands/moderation/vckick/ui/ErrorUI';
import { buildVCKickSuccessUI } from '@/commands/moderation/vckick/ui/SuccessUI';
import { buildVCKickNoPermissionUI } from '@/commands/moderation/vckick/ui/NoPermissionUI';

/* ── HELPERS ────────────────────────────────────────────────────────────── */

function canMoveMembers(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canMove = member.permissions.has(PermissionFlagsBits.MoveMembers);
  return isOwner || isAdmin || canMove;
}

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('vckick')
  .setDescription('Disconnect a user from voice channel')
  .addUserOption((option) =>
    option.setName('user').setDescription('User to disconnect from voice').setRequired(true),
  )
  .addStringOption((option) => option.setName('reason').setDescription('Reason for disconnecting'))
  .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers);

/* ── SLASH EXECUTE ──────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetUser = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');

  /**
   * PERMISSION CHECK
   */
  if (!canMoveMembers(guild, member)) {
    return interaction.reply({
      components: [buildVCKickNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SELF VC KICK PROTECTION
   */
  if (targetUser.id === interaction.user.id) {
    return interaction.reply({
      components: [
        buildVCKickErrorUI(
          interaction.client,
          guild,
          'Cannot Kick Yourself',
          'You cannot disconnect yourself from voice using this command.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (targetUser.id === interaction.client.user.id) {
    return interaction.reply({
      components: [
        buildVCKickErrorUI(
          interaction.client,
          guild,
          'Cannot Kick Bot',
          'I cannot disconnect myself from voice.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * RESOLVE TARGET MEMBER
   */
  const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);

  if (!targetMember) {
    return interaction.reply({
      components: [
        buildVCKickErrorUI(
          interaction.client,
          guild,
          'User Not Found',
          'That user is not in this server.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * CHECK IF IN VOICE
   */
  if (!targetMember.voice?.channel) {
    return interaction.reply({
      components: [
        buildVCKickErrorUI(
          interaction.client,
          guild,
          'Not in Voice',
          'That user is not connected to any voice channel.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * ROLE HIERARCHY
   */
  if (targetMember.roles.highest.position >= member.roles.highest.position) {
    return interaction.reply({
      components: [
        buildVCKickErrorUI(
          interaction.client,
          guild,
          'Role Hierarchy',
          'You cannot disconnect that user due to role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT ROLE HIERARCHY
   */
  const botMember = await guild.members.fetchMe();
  if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
    return interaction.reply({
      components: [
        buildVCKickErrorUI(
          interaction.client,
          guild,
          'Bot Role Hierarchy',
          'I cannot disconnect that user due to role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * DISCONNECT FROM VOICE
   */
  try {
    await targetMember.voice.disconnect(
      reason
        ? `VC kick by ${interaction.user.tag}: ${reason}`
        : `VC kick by ${interaction.user.tag}`,
    );

    logger.info(
      `[VCKick] ${interaction.user.tag} disconnected ${targetUser.tag} from voice in ${guild.name} (${guild.id}) | Reason: ${reason || 'No reason provided'}`,
    );

    return interaction.reply({
      components: [buildVCKickSuccessUI(targetUser, interaction.user, reason)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[VCKick] Failed to disconnect ${targetUser.tag}: ${(err as Error).message}`);

    return interaction.reply({
      components: [
        buildVCKickErrorUI(
          interaction.client,
          guild,
          'Disconnect Failed',
          `Failed to disconnect the user: ${(err as Error).message}`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }
}

/* ── PREFIX EXECUTE ─────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const member = await guild.members.fetch(message.author.id);

  /**
   * HELP
   */
  if (args[0] === 'help') {
    return message.reply({
      components: [buildVCKickHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canMoveMembers(guild, member)) {
    return message.reply({
      components: [buildVCKickNoPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * RESOLVE TARGET
   */
  const targetUser =
    message.mentions.users.first() ||
    (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);

  const reason = args.slice(1).join(' ').trim();

  if (!targetUser) {
    return message.reply({
      components: [buildVCKickHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SELF PROTECTION
   */
  if (targetUser.id === message.author.id) {
    return message.reply({
      components: [
        buildVCKickErrorUI(
          message.client,
          guild,
          'Cannot Kick Yourself',
          'You cannot disconnect yourself from voice using this command.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * BOT SELF PROTECTION
   */
  if (targetUser.id === message.client.user.id) {
    return message.reply({
      components: [
        buildVCKickErrorUI(
          message.client,
          guild,
          'Cannot Kick Bot',
          'I cannot disconnect myself from voice.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);

  if (!targetMember) {
    return message.reply({
      components: [
        buildVCKickErrorUI(
          message.client,
          guild,
          'User Not Found',
          'That user is not in this server.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * CHECK IF IN VOICE
   */
  if (!targetMember.voice?.channel) {
    return message.reply({
      components: [
        buildVCKickErrorUI(
          message.client,
          guild,
          'Not in Voice',
          'That user is not connected to any voice channel.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ROLE HIERARCHY
   */
  if (targetMember.roles.highest.position >= member.roles.highest.position) {
    return message.reply({
      components: [
        buildVCKickErrorUI(
          message.client,
          guild,
          'Role Hierarchy',
          'You cannot disconnect that user due to role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * BOT ROLE HIERARCHY
   */
  const botMember = await guild.members.fetchMe();
  if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
    return message.reply({
      components: [
        buildVCKickErrorUI(
          message.client,
          guild,
          'Bot Role Hierarchy',
          'I cannot disconnect that user due to role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DISCONNECT FROM VOICE
   */
  try {
    await targetMember.voice.disconnect(
      reason ? `VC kick by ${message.author.tag}: ${reason}` : `VC kick by ${message.author.tag}`,
    );

    logger.info(
      `[VCKick] ${message.author.tag} disconnected ${targetUser.tag} from voice in ${guild.name} (${guild.id}) | Reason: ${reason || 'No reason provided'}`,
    );

    return message.reply({
      components: [buildVCKickSuccessUI(targetUser, message.author, reason)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    logger.error(`[VCKick] Failed to disconnect ${targetUser.tag}: ${(err as Error).message}`);

    return message.reply({
      components: [
        buildVCKickErrorUI(
          message.client,
          guild,
          'Disconnect Failed',
          `Failed to disconnect the user: ${(err as Error).message}`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
