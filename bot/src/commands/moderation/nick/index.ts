import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildNickDMUI } from '@/commands/moderation/nick/ui/DMUI';
import { buildNickHelpUI } from '@/commands/moderation/nick/ui/HelpUI';
import { buildNickErrorUI } from '@/commands/moderation/nick/ui/ErrorUI';
import { buildNickSuccessUI } from '@/commands/moderation/nick/ui/SuccessUI';
import { buildNickNoPermissionUI } from '@/commands/moderation/nick/ui/NoPermissionUI';

/* ── HELPERS ────────────────────────────────────────────────────────────── */

/**
 * Check if the user has Manage Nicknames permission (or is admin/owner).
 */
function canManageNicknames(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageNicknames);
  return isOwner || isAdmin || canManage;
}

async function resolveMember(guild: any, userOrId: any) {
  const id = typeof userOrId === 'string' ? userOrId : userOrId?.id;
  if (!id) return null;

  return guild.members.fetch(id).catch(() => null);
}

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('nick')
  .setDescription("Change a member's nickname")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
  .addUserOption((opt) =>
    opt.setName('user').setDescription('User to change nickname').setRequired(true),
  )
  .addStringOption((opt) =>
    opt.setName('nickname').setDescription('New nickname for the user').setRequired(true),
  )
  .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the nickname change'))
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information'));

/* ── SLASH EXECUTE ──────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetUser = interaction.options.getUser('user');
  const nickname = interaction.options.getString('nickname');
  const reason = interaction.options.getString('reason');
  const showHelp = interaction.options.getBoolean('help');

  /**
   * PERMISSION CHECK
   */
  if (!canManageNicknames(guild, member)) {
    return interaction.reply({
      components: [buildNickNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildNickHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  if (!targetUser) {
    return interaction.reply({
      components: [
        buildNickErrorUI(
          interaction.client,
          guild,
          'Missing User',
          'Please provide the member you want to change the nickname for.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  if (!nickname) {
    return interaction.reply({
      components: [
        buildNickErrorUI(
          interaction.client,
          guild,
          'Missing Nickname',
          'Please provide a new nickname for the user.',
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
          buildNickErrorUI(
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
     * SELF-NICK CHECK
     */
    if (targetUser.id === interaction.user.id) {
      return interaction.editReply({
        components: [
          buildNickErrorUI(
            interaction.client,
            guild,
            'Cannot Change Own Nickname',
            'You cannot change your own nickname using this command. Use the server settings or the nickname command if available.',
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
          buildNickErrorUI(
            interaction.client,
            guild,
            'Cannot Change Bot Nickname',
            'I cannot change my own nickname using this command.',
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
          buildNickErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot change their nickname.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildNickErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'You cannot change the nickname of someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * BOT PERMISSION CHECK
     */
    if (!canManageNicknames(guild, botMember)) {
      return interaction.editReply({
        components: [
          buildNickErrorUI(
            interaction.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Nicknames` permission to change nicknames.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * APPLY NICKNAME CHANGE
     */
    try {
      await targetMember.setNickname(
        nickname,
        reason || `Nickname changed by ${interaction.user.tag}`,
      );
    } catch (setErr) {
      logger.error(`[Nick] Failed to set nickname: ${(setErr as Error).message}`);
      return interaction.editReply({
        components: [
          buildNickErrorUI(
            interaction.client,
            guild,
            'Failed to Change Nickname',
            `Could not change the nickname for ${targetMember.user.tag}. Ensure I have \`Manage Nicknames\` permission and am above them in the role hierarchy.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * DM USER
     */
    try {
      await targetMember.user.send({
        components: [buildNickDMUI(guild, interaction.user, nickname, reason)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[Nick] Failed to DM ${targetMember.user.tag}`);
    }

    await interaction.editReply({
      components: [
        buildNickSuccessUI(
          interaction.client,
          guild,
          targetMember.user,
          interaction.user,
          nickname,
          reason,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[Nick Command] ${(err as Error).message}`, err);
    return interaction.editReply({
      components: [
        buildNickErrorUI(
          interaction.client,
          guild,
          'Nickname Change Failed',
          'Failed to change the nickname. Check my permissions and role hierarchy.',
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
  if (args[0] === 'help' || args.length < 2) {
    return message.reply({
      components: [buildNickHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageNicknames(guild, member)) {
    return message.reply({
      components: [buildNickNoPermissionUI(message.client, guild)],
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
          buildNickErrorUI(
            message.client,
            guild,
            'Missing User',
            'Please mention or provide the ID of the member to change the nickname for.',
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
          buildNickErrorUI(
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
     * RESOLVE NICKNAME
     * args[0] = user (mention or ID)
     * args[1+] = new nickname (all remaining text, since nicknames can contain spaces)
     */
    const nickname = args.slice(1).join(' ');

    if (!nickname) {
      return message.reply({
        components: [
          buildNickErrorUI(
            message.client,
            guild,
            'Missing Nickname',
            'Please provide a new nickname for the user.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    const reason = undefined;

    /**
     * SELF-NICK CHECK
     */
    if (targetUser.id === message.author.id) {
      return message.reply({
        components: [
          buildNickErrorUI(
            message.client,
            guild,
            'Cannot Change Own Nickname',
            'You cannot change your own nickname using this command.',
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
          buildNickErrorUI(
            message.client,
            guild,
            'Cannot Change Bot Nickname',
            'I cannot change my own nickname using this command.',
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
          buildNickErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot change their nickname.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return message.reply({
        components: [
          buildNickErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'You cannot change the nickname of someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * BOT PERMISSION CHECK
     */
    if (!canManageNicknames(guild, botMember)) {
      return message.reply({
        components: [
          buildNickErrorUI(
            message.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Nicknames` permission to change nicknames.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * APPLY NICKNAME CHANGE
     */
    try {
      await targetMember.setNickname(
        nickname,
        reason || `Nickname changed by ${message.author.tag}`,
      );
    } catch (setErr) {
      logger.error(`[Nick Prefix] Failed to set nickname: ${(setErr as Error).message}`);
      return message.reply({
        components: [
          buildNickErrorUI(
            message.client,
            guild,
            'Failed to Change Nickname',
            `Could not change the nickname for ${targetMember.user.tag}. Ensure I have \`Manage Nicknames\` permission and am above them in the role hierarchy.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * DM USER
     */
    try {
      await targetMember.user.send({
        components: [buildNickDMUI(guild, message.author, nickname, reason)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[Nick Prefix] Failed to DM ${targetMember.user.tag}`);
    }

    await message.reply({
      components: [
        buildNickSuccessUI(
          message.client,
          guild,
          targetMember.user,
          message.author,
          nickname,
          reason,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error(`[Nick Prefix] ${(err as Error).message}`, err);
    return message.reply({
      components: [
        buildNickErrorUI(
          message.client,
          guild,
          'Nickname Change Failed',
          'Failed to change the nickname. Check my permissions and role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }
}
