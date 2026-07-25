import { ChannelType, MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildMuteTextHelpUI } from '@/commands/moderation/mutetext/ui/HelpUI';
import { buildMuteTextErrorUI } from '@/commands/moderation/mutetext/ui/ErrorUI';
import { buildMuteTextUnmuteUI } from '@/commands/moderation/mutetext/ui/UnmuteUI';
import { buildMuteTextSuccessUI } from '@/commands/moderation/mutetext/ui/SuccessUI';
import { buildMuteTextTimeFormatUI } from '@/commands/moderation/mutetext/ui/TimeFormatUI';
import { buildMuteTextNoPermissionUI } from '@/commands/moderation/mutetext/ui/NoPermissionUI';
import { buildMuteTextAlreadyMutedUI } from '@/commands/moderation/mutetext/ui/AlreadyMutedUI';
import { buildMuteTextDMUI } from '@/commands/moderation/mutetext/ui/DMUI';

/* ── CONSTANTS ──────────────────────────────────────────────────────────── */

const MUTE_ROLE_NAME = 'Text Mute';

const TEXT_CHANNEL_TYPES: ChannelType[] = [
  ChannelType.GuildText,
  ChannelType.GuildAnnouncement,
  ChannelType.GuildForum,
  ChannelType.GuildMedia,
  ChannelType.PublicThread,
  ChannelType.PrivateThread,
  ChannelType.AnnouncementThread,
];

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

/**
 * Parse a time string (e.g. "10m", "1h", "1d") into seconds.
 */
function parseDuration(input: string): number | null {
  const match = input.match(/^(\d+)(m|h|d|w|mo|y)$/);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    m: 60,
    h: 3600,
    d: 86400,
    w: 604800,
    mo: 2592000, // 30 days
    y: 31536000, // 365 days
  };

  return value * multipliers[unit];
}

async function resolveMember(guild: any, userOrId: any) {
  const id = typeof userOrId === 'string' ? userOrId : userOrId?.id;
  if (!id) return null;

  return guild.members.fetch(id).catch(() => null);
}

/**
 * Find or create the "Text Mute" role and set up channel permission overwrites.
 */
async function findOrCreateTextMuteRole(guild: any): Promise<{ role: any; created: boolean }> {
  let role = guild.roles.cache.find((r: any) => r.name === MUTE_ROLE_NAME);
  if (role) return { role, created: false };

  role = await guild.roles.create({
    name: MUTE_ROLE_NAME,
    colors: { primaryColor: 0x81848e },
    reason: 'Text Mute role created by bot for muting members in text channels',
    permissions: [],
  });

  // Deny text-sending permissions in all text-based channels
  const channels = guild.channels.cache.filter((ch: any) => TEXT_CHANNEL_TYPES.includes(ch.type));

  for (const [, channel] of channels) {
    try {
      await channel.permissionOverwrites.edit(role, {
        SendMessages: false,
        AddReactions: false,
        SendMessagesInThreads: false,
        CreatePublicThreads: false,
        CreatePrivateThreads: false,
      });
    } catch {
      // Skip channels we can't edit (e.g. bot lacks permission)
    }
  }

  return { role, created: true };
}

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('mutetext')
  .setDescription('Mute a member in text channels')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addUserOption((opt) => opt.setName('user').setDescription('User to text mute').setRequired(true))
  .addStringOption((opt) =>
    opt.setName('time').setDescription('Mute duration (e.g. 10m, 1h, 1d, 1w, 1mo, 1y)'),
  )
  .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the text mute'))
  .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information'));

/* ── SLASH EXECUTE ──────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetUser = interaction.options.getUser('user');
  const timeString = interaction.options.getString('time');
  const reason = interaction.options.getString('reason');
  const showHelp = interaction.options.getBoolean('help');

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return interaction.reply({
      components: [buildMuteTextNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildMuteTextHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  if (!targetUser) {
    return interaction.reply({
      components: [
        buildMuteTextErrorUI(
          interaction.client,
          guild,
          'Missing User',
          'Please provide the member you want to text mute.',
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
          buildMuteTextErrorUI(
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
     * VALIDATE TIME FORMAT
     */
    const time = timeString ? parseDuration(timeString) : null;

    if (timeString !== null && time === null) {
      return interaction.editReply({
        components: [buildMuteTextTimeFormatUI(interaction.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * SELF-MUTE CHECK
     */
    if (targetUser.id === interaction.user.id) {
      return interaction.editReply({
        components: [
          buildMuteTextErrorUI(
            interaction.client,
            guild,
            'Cannot Mute Yourself',
            'You cannot text mute yourself.',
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
          buildMuteTextErrorUI(
            interaction.client,
            guild,
            'Cannot Mute Bot',
            'I cannot text mute myself.',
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
          buildMuteTextErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot assign them the Text Mute role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildMuteTextErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'You cannot mute someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * FIND OR CREATE TEXT MUTE ROLE
     */
    if (!canManageRoles(guild, botMember)) {
      return interaction.editReply({
        components: [
          buildMuteTextErrorUI(
            interaction.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Roles` permission to manage the Text Mute role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const { role: muteRole, created: roleCreated } = await findOrCreateTextMuteRole(guild);

    /**
     * CHECK TEXT MUTE ROLE POSITION
     */
    if (muteRole.position >= botMember.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildMuteTextErrorUI(
            interaction.client,
            guild,
            'Role Position Error',
            `The \`${MUTE_ROLE_NAME}\` role is positioned above my highest role. Move it below my highest role in the server settings.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * CHECK IF ALREADY MUTED
     */
    if (targetMember.roles.cache.has(muteRole.id)) {
      return interaction.editReply({
        components: [
          buildMuteTextAlreadyMutedUI(interaction.client, guild, targetMember.user, muteRole),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * APPLY MUTE ROLE
     */
    try {
      await targetMember.roles.add(muteRole, reason || `Text muted by ${interaction.user.tag}`);
    } catch (addErr) {
      logger.error(`[MuteText] Failed to add role: ${(addErr as Error).message}`);
      return interaction.editReply({
        components: [
          buildMuteTextErrorUI(
            interaction.client,
            guild,
            'Failed to Assign Role',
            `Could not assign the \`${MUTE_ROLE_NAME}\` role. Ensure my role is above the \`${MUTE_ROLE_NAME}\` role and I have \`Manage Roles\` permission.`,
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
        components: [buildMuteTextDMUI(guild, interaction.user, reason, time)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[MuteText] Failed to DM ${targetMember.user.tag}`);
    }

    await interaction.editReply({
      components: [
        buildMuteTextSuccessUI(
          interaction.client,
          guild,
          targetMember.user,
          interaction.user,
          reason,
          time,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });

    /**
     * SCHEDULE AUTO-UNMUTE
     */
    if (time !== null) {
      setTimeout(async () => {
        try {
          // Re-fetch the member in case they left and rejoined
          const currentMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!currentMember) return;

          await currentMember.roles.remove(muteRole, 'Text mute duration expired');

          await interaction.followUp({
            components: [
              buildMuteTextUnmuteUI(interaction.client, guild, targetMember.user, muteRole),
            ],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
          });
        } catch (err) {
          logger.error(`[MuteText Unmute] ${(err as Error).message}`);
        }
      }, time * 1000);
    }
  } catch (err) {
    logger.error(`[MuteText Command] ${(err as Error).message}`, err);
    return interaction.editReply({
      components: [
        buildMuteTextErrorUI(
          interaction.client,
          guild,
          'Mute Failed',
          'Failed to text mute the member. Check my permissions and role hierarchy.',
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
      components: [buildMuteTextHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return message.reply({
      components: [buildMuteTextNoPermissionUI(message.client, guild)],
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
          buildMuteTextErrorUI(
            message.client,
            guild,
            'Missing User',
            'Please mention or provide the ID of the member to text mute.',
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
          buildMuteTextErrorUI(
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
     * RESOLVE TIME AND REASON
     * args[0] = user (mention or ID)
     * args[1] = optional time string
     * args[2+] = optional reason
     */
    let time: number | null = null;
    let reason: string | undefined;

    // If args[1] looks like a time string, parse it
    if (args[1]) {
      const parsed = parseDuration(args[1]);
      if (parsed !== null) {
        time = parsed;
        reason = args.slice(2).join(' ') || undefined;
      } else {
        reason = args.slice(1).join(' ') || undefined;
      }
    }

    /**
     * VALIDATE TIME FORMAT
     */
    if (args[1] && time === null && !/^\d{17,20}$/.test(args[1])) {
      // If args[1] is not a user ID and not a valid time, show time format error
      // But if it looks like a reason, it's fine (time is null = permanent)
    }

    /**
     * SELF-MUTE CHECK
     */
    if (targetUser.id === message.author.id) {
      return message.reply({
        components: [
          buildMuteTextErrorUI(
            message.client,
            guild,
            'Cannot Mute Yourself',
            'You cannot text mute yourself.',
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
          buildMuteTextErrorUI(
            message.client,
            guild,
            'Cannot Mute Bot',
            'I cannot text mute myself.',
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
          buildMuteTextErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot assign them the Text Mute role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return message.reply({
        components: [
          buildMuteTextErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'You cannot mute someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * FIND OR CREATE TEXT MUTE ROLE
     */
    if (!canManageRoles(guild, botMember)) {
      return message.reply({
        components: [
          buildMuteTextErrorUI(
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

    const { role: muteRole, created: roleCreated } = await findOrCreateTextMuteRole(guild);

    /**
     * CHECK TEXT MUTE ROLE POSITION
     */
    if (muteRole.position >= botMember.roles.highest.position) {
      return message.reply({
        components: [
          buildMuteTextErrorUI(
            message.client,
            guild,
            'Role Position Error',
            `The \`${MUTE_ROLE_NAME}\` role is positioned above my highest role. Move it below my highest role in the server settings.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * CHECK IF ALREADY MUTED
     */
    if (targetMember.roles.cache.has(muteRole.id)) {
      return message.reply({
        components: [
          buildMuteTextAlreadyMutedUI(message.client, guild, targetMember.user, muteRole),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * APPLY MUTE ROLE
     */
    try {
      await targetMember.roles.add(muteRole, reason || `Text muted by ${message.author.tag}`);
    } catch (addErr) {
      logger.error(`[MuteText Prefix] Failed to add role: ${(addErr as Error).message}`);
      return message.reply({
        components: [
          buildMuteTextErrorUI(
            message.client,
            guild,
            'Failed to Assign Role',
            `Could not assign the \`${MUTE_ROLE_NAME}\` role. Ensure my role is above the \`${MUTE_ROLE_NAME}\` role and I have \`Manage Roles\` permission.`,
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
        components: [buildMuteTextDMUI(guild, message.author, reason, time)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[MuteText Prefix] Failed to DM ${targetMember.user.tag}`);
    }

    await message.reply({
      components: [
        buildMuteTextSuccessUI(
          message.client,
          guild,
          targetMember.user,
          message.author,
          reason,
          time,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });

    /**
     * SCHEDULE AUTO-UNMUTE
     */
    if (time !== null) {
      setTimeout(async () => {
        try {
          const currentMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!currentMember) return;

          await currentMember.roles.remove(muteRole, 'Text mute duration expired');

          await message.reply({
            components: [buildMuteTextUnmuteUI(message.client, guild, targetMember.user, muteRole)],
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: { parse: [] },
          });
        } catch (err) {
          logger.error(`[MuteText Prefix Unmute] ${(err as Error).message}`);
        }
      }, time * 1000);
    }
  } catch (err) {
    logger.error(`[MuteText Prefix] ${(err as Error).message}`, err);
    return message.reply({
      components: [
        buildMuteTextErrorUI(
          message.client,
          guild,
          'Mute Failed',
          'Failed to text mute the member. Check my permissions and role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }
}
