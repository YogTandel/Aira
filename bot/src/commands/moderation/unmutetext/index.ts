import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildUnmuteTextHelpUI } from '@/commands/moderation/unmutetext/ui/HelpUI';
import { buildUnmuteTextErrorUI } from '@/commands/moderation/unmutetext/ui/ErrorUI';
import { buildUnmuteTextSuccessUI } from '@/commands/moderation/unmutetext/ui/SuccessUI';
import { buildUnmuteTextNoPermissionUI } from '@/commands/moderation/unmutetext/ui/NoPermissionUI';
import { buildUnmuteTextNotMutedUI } from '@/commands/moderation/unmutetext/ui/NotMutedUI';
import { buildUnmuteTextDMUI } from '@/commands/moderation/unmutetext/ui/DMUI';

/* ── CONSTANTS ──────────────────────────────────────────────────────────── */

const MUTE_ROLE_NAME = 'Text Mute';

/* ── HELPERS ────────────────────────────────────────────────────────────── */

/**
 * Check if the user has Manage Roles permission (or is admin/owner).
 */
function canManageRoles(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageRoles);
  return isOwner || isAdmin || canManage;
}

async function resolveMember(guild: any, userOrId: any) {
  const id = typeof userOrId === 'string' ? userOrId : userOrId?.id;
  if (!id) return null;

  return guild.members.fetch(id).catch(() => null);
}

/**
 * Find the "Text Mute" role in the guild. Returns null if it doesn't exist.
 */
async function findTextMuteRole(guild: any): Promise<{ role: any } | null> {
  const role = guild.roles.cache.find((r: any) => r.name === MUTE_ROLE_NAME);
  if (!role) return null;

  return { role };
}

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('unmutetext')
  .setDescription('Remove text mute from a member')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addUserOption((opt) => opt.setName('user').setDescription('User to unmute').setRequired(true))
  .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the unmute'))
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information'));

/* ── SLASH EXECUTE ──────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetUser = interaction.options.getUser('user');
  const reason = interaction.options.getString('reason');
  const showHelp = interaction.options.getBoolean('help');

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return interaction.reply({
      components: [buildUnmuteTextNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildUnmuteTextHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  if (!targetUser) {
    return interaction.reply({
      components: [
        buildUnmuteTextErrorUI(
          interaction.client,
          guild,
          'Missing User',
          'Please provide the member you want to unmute.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });

  try {
    const targetMember = await resolveMember(guild, targetUser);

    if (!targetMember) {
      return interaction.editReply({
        components: [
          buildUnmuteTextErrorUI(
            interaction.client,
            guild,
            'Member Not Found',
            'That user is not in this server.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * FIND TEXT MUTE ROLE
     */
    const muteRoleData = await findTextMuteRole(guild);

    if (!muteRoleData) {
      return interaction.editReply({
        components: [
          buildUnmuteTextErrorUI(
            interaction.client,
            guild,
            'No Mute Role Found',
            'The `Text Mute` role has not been created yet. No one is currently text muted.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const muteRole = muteRoleData.role;

    /**
     * CHECK IF USER IS ACTUALLY MUTED
     */
    if (!targetMember.roles.cache.has(muteRole.id)) {
      return interaction.editReply({
        components: [
          buildUnmuteTextNotMutedUI(interaction.client, guild, targetMember.user, MUTE_ROLE_NAME),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * SELF-UNMUTE CHECK
     */
    if (targetUser.id === interaction.user.id) {
      return interaction.editReply({
        components: [
          buildUnmuteTextErrorUI(
            interaction.client,
            guild,
            'Cannot Unmute Yourself',
            'You cannot remove the text mute from yourself.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * BOT CHECK
     */
    if (targetUser.id === interaction.client.user.id) {
      return interaction.editReply({
        components: [
          buildUnmuteTextErrorUI(
            interaction.client,
            guild,
            'Cannot Unmute Bot',
            'I cannot remove the text mute from myself.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * ROLE HIERARCHY CHECK
     */
    const botMember = await guild.members.fetchMe();

    if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildUnmuteTextErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot remove the Text Mute role from them.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildUnmuteTextErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'You cannot unmute someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * BOT PERMISSION CHECK
     */
    if (!canManageRoles(guild, botMember)) {
      return interaction.editReply({
        components: [
          buildUnmuteTextErrorUI(
            interaction.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Roles` permission to manage the Text Mute role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * REMOVE MUTE ROLE
     */
    await targetMember.roles.remove(muteRole, reason || `Text unmuted by ${interaction.user.tag}`);

    /**
     * DM USER
     */
    try {
      await targetMember.user.send({
        components: [buildUnmuteTextDMUI(guild, interaction.user, reason)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[UnmuteText] Failed to DM ${targetMember.user.tag}`);
    }

    return interaction.editReply({
      components: [
        buildUnmuteTextSuccessUI(
          interaction.client,
          guild,
          targetMember.user,
          interaction.user,
          reason,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[UnmuteText Command] ${(err as Error).message}`);
    return interaction.editReply({
      components: [
        buildUnmuteTextErrorUI(
          interaction.client,
          guild,
          'Unmute Failed',
          'Failed to remove the text mute. Check my permissions and role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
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
  if (args[0] === 'help' || args.length === 0) {
    return message.reply({
      components: [buildUnmuteTextHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return message.reply({
      components: [buildUnmuteTextNoPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  try {
    /**
     * RESOLVE TARGET USER
     */
    const targetUser =
      message.mentions.users.first() ||
      (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);

    if (!targetUser) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'Missing User',
            'Please mention or provide the ID of the member to unmute.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    const targetMember = await resolveMember(guild, targetUser);

    if (!targetMember) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'Member Not Found',
            'That user is not in this server.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * RESOLVE REASON
     */
    const reason = args.slice(1).join(' ') || undefined;

    /**
     * FIND TEXT MUTE ROLE
     */
    const muteRoleData = await findTextMuteRole(guild);

    if (!muteRoleData) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'No Mute Role Found',
            'The `Text Mute` role has not been created yet. No one is currently text muted.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    const muteRole = muteRoleData.role;

    /**
     * CHECK IF USER IS ACTUALLY MUTED
     */
    if (!targetMember.roles.cache.has(muteRole.id)) {
      return message.reply({
        components: [
          buildUnmuteTextNotMutedUI(message.client, guild, targetMember.user, MUTE_ROLE_NAME),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * SELF-UNMUTE CHECK
     */
    if (targetUser.id === message.author.id) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'Cannot Unmute Yourself',
            'You cannot remove the text mute from yourself.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * BOT CHECK
     */
    if (targetUser.id === message.client.user.id) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'Cannot Unmute Bot',
            'I cannot remove the text mute from myself.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * ROLE HIERARCHY CHECK
     */
    const botMember = await guild.members.fetchMe();

    if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot remove the Text Mute role from them.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'You cannot unmute someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * BOT PERMISSION CHECK
     */
    if (!canManageRoles(guild, botMember)) {
      return message.reply({
        components: [
          buildUnmuteTextErrorUI(
            message.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Roles` permission to manage the Text Mute role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * REMOVE MUTE ROLE
     */
    await targetMember.roles.remove(muteRole, reason || `Text unmuted by ${message.author.tag}`);

    /**
     * DM USER
     */
    try {
      await targetMember.user.send({
        components: [buildUnmuteTextDMUI(guild, message.author, reason)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[UnmuteText Prefix] Failed to DM ${targetMember.user.tag}`);
    }

    return message.reply({
      components: [
        buildUnmuteTextSuccessUI(message.client, guild, targetMember.user, message.author, reason),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[UnmuteText Prefix] ${(err as Error).message}`);
    return message.reply({
      components: [
        buildUnmuteTextErrorUI(
          message.client,
          guild,
          'Unmute Failed',
          'Failed to remove the text mute. Check my permissions and role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }
}
