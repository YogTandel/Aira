import {
  ChannelType,
  MessageFlags,
  OverwriteType,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';

import { logger } from '@/utils/logger';
import { env } from '@/config/env';
import { buildPrisonDMUI } from '@/commands/moderation/prison/ui/DMUI';
import { buildPrisonHelpUI } from '@/commands/moderation/prison/ui/HelpUI';
import { buildPrisonErrorUI } from '@/commands/moderation/prison/ui/ErrorUI';
import { buildPrisonReleaseUI } from '@/commands/moderation/prison/ui/ReleaseUI';
import { buildPrisonSuccessUI } from '@/commands/moderation/prison/ui/SuccessUI';
import { buildPrisonReleaseDMUI } from '@/commands/moderation/prison/ui/ReleaseDMUI';
import { buildPrisonTimeFormatUI } from '@/commands/moderation/prison/ui/TimeFormatUI';
import { buildPrisonNoPermissionUI } from '@/commands/moderation/prison/ui/NoPermissionUI';
import { buildAlreadyPrisonedUI } from '@/commands/moderation/prison/ui/AlreadyPrisonedUI';
import { buildCannotActionDevUI } from '@/commands/moderation/shared/ui/CannotActionDevUI';

/* ── CONSTANTS ──────────────────────────────────────────────────────────── */

const PRISON_ROLE_NAME = 'Prison';
const PRISON_CHANNEL_NAME = 'prison';
const PRISON_CATEGORY_NAME = 'PRISON';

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
 * Check if the user has Manage Channels permission (or is admin/owner).
 */
function canManageChannels(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageChannels);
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
 * Store previous roles for restoration on release.
 * Key: guildId-userId, Value: array of role IDs
 */
const prisonStore = new Map<string, string[]>();

/**
 * Find or create the "Prison" role.
 */
async function findOrCreatePrisonRole(guild: any): Promise<{ role: any; created: boolean }> {
  let role = guild.roles.cache.find((r: any) => r.name === PRISON_ROLE_NAME);
  if (role) return { role, created: false };

  role = await guild.roles.create({
    name: PRISON_ROLE_NAME,
    colors: { primaryColor: 0x2b2d31 },
    reason: 'Prison role created by bot for imprisoning members',
    permissions: [],
  });

  return { role, created: true };
}

/**
 * Apply permission overwrites for the Prison role across ALL channels:
 * - Prison channel: allow ViewChannel + SendMessages
 * - Every other channel: deny ViewChannel (so prisoned users can only see the prison channel)
 *
 * This is called every time someone is imprisoned so that new channels
 * created after initial setup also get the correct overwrites.
 */
async function ensurePrisonRolePermissions(
  guild: any,
  prisonRole: any,
  prisonChannel: any,
): Promise<void> {
  const textChannelTypes = [
    ChannelType.GuildText,
    ChannelType.GuildAnnouncement,
    ChannelType.GuildForum,
    ChannelType.GuildMedia,
    ChannelType.PublicThread,
    ChannelType.PrivateThread,
    ChannelType.AnnouncementThread,
    ChannelType.GuildVoice,
    ChannelType.GuildStageVoice,
  ];

  for (const [, channel] of guild.channels.cache) {
    // Skip non-text/voice channels like categories, forums (handled at parent level)
    if (!textChannelTypes.includes(channel.type)) continue;

    try {
      const isPrisonChannel =
        channel.id === prisonChannel.id || channel.name.toLowerCase() === PRISON_CHANNEL_NAME;

      if (isPrisonChannel) {
        // Prison channel — allow the Prison role to view and send
        await channel.permissionOverwrites.edit(prisonRole, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true,
          AddReactions: true,
          AttachFiles: true,
          EmbedLinks: true,
        });
      } else {
        // All other channels — deny ViewChannel so prisoned users can't see them
        await channel.permissionOverwrites.edit(prisonRole, {
          ViewChannel: false,
          SendMessages: false,
        });
      }
    } catch {
      // Skip channels we don't have permission to edit
    }
  }
}

/**
 * Find or create the prison text channel.
 */
async function findOrCreatePrisonChannel(
  guild: any,
  prisonRole: any,
): Promise<{ channel: any; created: boolean }> {
  // Look for existing prison channel
  let channel = guild.channels.cache.find(
    (ch: any) => ch.type === ChannelType.GuildText && ch.name.toLowerCase() === PRISON_CHANNEL_NAME,
  );
  if (channel) return { channel, created: false };

  // Find or create a "PRISON" category
  let category = guild.channels.cache.find(
    (ch: any) =>
      (ch.type === ChannelType.GuildCategory || ch.type === 4) && ch.name === PRISON_CATEGORY_NAME,
  );

  if (!category) {
    category = await guild.channels.create({
      name: PRISON_CATEGORY_NAME,
      type: ChannelType.GuildCategory,
      reason: 'Prison category created by bot for imprisoning members',
    });
  }

  // Create the prison text channel under the category
  channel = await guild.channels.create({
    name: PRISON_CHANNEL_NAME,
    type: ChannelType.GuildText,
    parent: category.id,
    reason: 'Prison channel created by bot for imprisoned members',
    permissionOverwrites: [
      {
        id: guild.id, // @everyone
        deny: [PermissionFlagsBits.ViewChannel],
        type: OverwriteType.Role,
      },
      {
        id: prisonRole.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AddReactions,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.EmbedLinks,
        ],
        type: OverwriteType.Role,
      },
    ],
  });

  return { channel, created: true };
}

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('prison')
  .setDescription('Restrict a member to the prison channel for a duration')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addUserOption((opt) => opt.setName('user').setDescription('User to imprison').setRequired(true))
  .addStringOption((opt) =>
    opt
      .setName('time')
      .setDescription('Prison duration (e.g. 10m, 1h, 1d, 1w, 1mo, 1y)')
      .setRequired(true),
  )
  .addStringOption((opt) => opt.setName('reason').setDescription('Reason for the prison'))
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
      components: [buildPrisonNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildPrisonHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  if (!targetUser) {
    return interaction.reply({
      components: [
        buildPrisonErrorUI(
          interaction.client,
          guild,
          'Missing User',
          'Please provide the member you want to imprison.',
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
          buildPrisonErrorUI(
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
     * VALIDATE TIME FORMAT (required for prison)
     */
    const time = timeString ? parseDuration(timeString) : null;

    if (!timeString || time === null) {
      return interaction.editReply({
        components: [buildPrisonTimeFormatUI(interaction.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * SELF-PRISON CHECK
     */
    if (targetUser.id === interaction.user.id) {
      return interaction.editReply({
        components: [
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Cannot Prison Yourself',
            'You cannot imprison yourself.',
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
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Cannot Prison Bot',
            'I cannot imprison myself.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (env.DEVS_IDS.includes(targetUser.id)) {
      return interaction.editReply({
        components: [buildCannotActionDevUI('Prison', targetUser)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * ROLE HIERARCHY CHECK
     */
    const botMember = await guild.members.fetchMe();

    if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot assign them the Prison role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Role Hierarchy',
            'You cannot imprison someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * BOT PERMISSION CHECKS
     */
    if (!canManageRoles(guild, botMember)) {
      return interaction.editReply({
        components: [
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Roles` permission to manage the Prison role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (!canManageChannels(guild, botMember)) {
      return interaction.editReply({
        components: [
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Channels` permission to create/manage the prison channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * FIND OR CREATE PRISON ROLE
     */
    const { role: prisonRole, created: roleCreated } = await findOrCreatePrisonRole(guild);

    /**
     * CHECK PRISON ROLE POSITION
     */
    if (prisonRole.position >= botMember.roles.highest.position) {
      return interaction.editReply({
        components: [
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Role Position Error',
            `The \`${PRISON_ROLE_NAME}\` role is positioned above my highest role. Move it below my highest role in the server settings.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * CHECK IF ALREADY PRISONED
     */
    if (targetMember.roles.cache.has(prisonRole.id)) {
      return interaction.editReply({
        components: [buildAlreadyPrisonedUI(interaction.client, guild, targetMember.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * FIND OR CREATE PRISON CHANNEL
     */
    const { channel: prisonChannel, created: channelCreated } = await findOrCreatePrisonChannel(
      guild,
      prisonRole,
    );

    /**
     * ENSURE PRISON ROLE PERMISSIONS IN ALL CHANNELS
     * Denies ViewChannel everywhere except the prison channel.
     * Runs every time so new channels get handled too.
     */
    await ensurePrisonRolePermissions(guild, prisonRole, prisonChannel);

    /**
     * STORE PREVIOUS ROLES AND REMOVE THEM
     */
    const previousRoles = targetMember.roles.cache
      .filter((r: any) => r.id !== guild.id && r.id !== prisonRole.id)
      .map((r: any) => r.id);

    if (previousRoles.length > 0) {
      try {
        await targetMember.roles.remove(previousRoles, `Imprisoned by ${interaction.user.tag}`);
      } catch (removeErr) {
        logger.error(`[Prison] Failed to remove roles: ${(removeErr as Error).message}`);
        return interaction.editReply({
          components: [
            buildPrisonErrorUI(
              interaction.client,
              guild,
              'Failed to Remove Roles',
              "Could not remove the member's roles. Check my role position and permissions.",
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    }

    /**
     * ASSIGN PRISON ROLE
     */
    try {
      await targetMember.roles.add(prisonRole, reason || `Imprisoned by ${interaction.user.tag}`);
    } catch (addErr) {
      logger.error(`[Prison] Failed to add role: ${(addErr as Error).message}`);
      return interaction.editReply({
        components: [
          buildPrisonErrorUI(
            interaction.client,
            guild,
            'Failed to Assign Role',
            `Could not assign the \`${PRISON_ROLE_NAME}\` role. Ensure my role is above it.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * STORE ROLES FOR LATER RESTORATION
     */
    const storeKey = `${guild.id}-${targetUser.id}`;
    prisonStore.set(storeKey, previousRoles);

    /**
     * DM USER
     */
    try {
      await targetMember.user.send({
        components: [buildPrisonDMUI(guild, interaction.user, reason, time)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[Prison] Failed to DM ${targetMember.user.tag}`);
    }

    await interaction.editReply({
      components: [
        buildPrisonSuccessUI(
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
     * SCHEDULE AUTO-RELEASE
     */
    if (time !== null) {
      setTimeout(async () => {
        try {
          const currentMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!currentMember) return;

          // Remove prison role
          if (currentMember.roles.cache.has(prisonRole.id)) {
            await currentMember.roles.remove(prisonRole, 'Prison duration expired');
          }

          // Restore previous roles
          const savedRoles = prisonStore.get(storeKey);
          if (savedRoles && savedRoles.length > 0) {
            const restoreRoles = savedRoles.filter((roleId: string) => {
              const role = guild.roles.cache.get(roleId);
              return role && role.position < botMember.roles.highest.position;
            });

            if (restoreRoles.length > 0) {
              await currentMember.roles.add(restoreRoles, 'Roles restored after prison release');
            }
          }

          prisonStore.delete(storeKey);

          // DM the user about release
          try {
            await currentMember.user.send({
              components: [buildPrisonReleaseDMUI(guild)],
              flags: MessageFlags.IsComponentsV2,
            });
          } catch {
            // DMs might be disabled
          }

          // Follow-up in the channel where the command was run
          await interaction.followUp({
            components: [buildPrisonReleaseUI(interaction.client, guild, targetMember.user)],
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
          });
        } catch (err) {
          logger.error(`[Prison Release] ${(err as Error).message}`);
        }
      }, time * 1000);
    }
  } catch (err) {
    logger.error(`[Prison Command] ${(err as Error).message}`, err);
    return interaction.editReply({
      components: [
        buildPrisonErrorUI(
          interaction.client,
          guild,
          'Prison Failed',
          'Failed to imprison the member. Check my permissions and role hierarchy.',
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
      components: [buildPrisonHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return message.reply({
      components: [buildPrisonNoPermissionUI(message.client, guild)],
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
          buildPrisonErrorUI(
            message.client,
            guild,
            'Missing User',
            'Please mention or provide the ID of the member to imprison.',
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
          buildPrisonErrorUI(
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
     * args[1] = time string (required)
     * args[2+] = optional reason
     */
    let time: number | null = null;
    let reason: string | undefined;

    if (args[1]) {
      const parsed = parseDuration(args[1]);
      if (parsed !== null) {
        time = parsed;
        reason = args.slice(2).join(' ') || undefined;
      }
    }

    /**
     * VALIDATE TIME (required for prison)
     */
    if (time === null) {
      return message.reply({
        components: [buildPrisonTimeFormatUI(message.client, guild)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * SELF-PRISON CHECK
     */
    if (targetUser.id === message.author.id) {
      return message.reply({
        components: [
          buildPrisonErrorUI(
            message.client,
            guild,
            'Cannot Prison Yourself',
            'You cannot imprison yourself.',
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
          buildPrisonErrorUI(
            message.client,
            guild,
            'Cannot Prison Bot',
            'I cannot imprison myself.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (env.DEVS_IDS.includes(targetUser.id)) {
      return message.reply({
        components: [buildCannotActionDevUI('Prison', targetUser)],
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
          buildPrisonErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'That member has a higher role than me. I cannot assign them the Prison role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (targetMember.roles.highest.position >= member.roles.highest.position) {
      return message.reply({
        components: [
          buildPrisonErrorUI(
            message.client,
            guild,
            'Role Hierarchy',
            'You cannot imprison someone with a role equal to or higher than yours.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * BOT PERMISSION CHECKS
     */
    if (!canManageRoles(guild, botMember)) {
      return message.reply({
        components: [
          buildPrisonErrorUI(
            message.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Roles` permission to manage the Prison role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (!canManageChannels(guild, botMember)) {
      return message.reply({
        components: [
          buildPrisonErrorUI(
            message.client,
            guild,
            'Bot Missing Permission',
            'I need the `Manage Channels` permission to create/manage the prison channel.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * FIND OR CREATE PRISON ROLE
     */
    const { role: prisonRole, created: roleCreated } = await findOrCreatePrisonRole(guild);

    /**
     * CHECK PRISON ROLE POSITION
     */
    if (prisonRole.position >= botMember.roles.highest.position) {
      return message.reply({
        components: [
          buildPrisonErrorUI(
            message.client,
            guild,
            'Role Position Error',
            `The \`${PRISON_ROLE_NAME}\` role is positioned above my highest role. Move it below my highest role in the server settings.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * CHECK IF ALREADY PRISONED
     */
    if (targetMember.roles.cache.has(prisonRole.id)) {
      return message.reply({
        components: [buildAlreadyPrisonedUI(message.client, guild, targetMember.user)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * FIND OR CREATE PRISON CHANNEL
     */
    const { channel: prisonChannel, created: channelCreated } = await findOrCreatePrisonChannel(
      guild,
      prisonRole,
    );

    /**
     * ENSURE PRISON ROLE PERMISSIONS IN ALL CHANNELS
     * Denies ViewChannel everywhere except the prison channel.
     */
    await ensurePrisonRolePermissions(guild, prisonRole, prisonChannel);

    /**
     * STORE PREVIOUS ROLES AND REMOVE THEM
     */
    const previousRoles = targetMember.roles.cache
      .filter((r: any) => r.id !== guild.id && r.id !== prisonRole.id)
      .map((r: any) => r.id);

    if (previousRoles.length > 0) {
      try {
        await targetMember.roles.remove(previousRoles, `Imprisoned by ${message.author.tag}`);
      } catch (removeErr) {
        logger.error(`[Prison Prefix] Failed to remove roles: ${(removeErr as Error).message}`);
        return message.reply({
          components: [
            buildPrisonErrorUI(
              message.client,
              guild,
              'Failed to Remove Roles',
              "Could not remove the member's roles. Check my role position and permissions.",
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      }
    }

    /**
     * ASSIGN PRISON ROLE
     */
    try {
      await targetMember.roles.add(prisonRole, reason || `Imprisoned by ${message.author.tag}`);
    } catch (addErr) {
      logger.error(`[Prison Prefix] Failed to add role: ${(addErr as Error).message}`);
      return message.reply({
        components: [
          buildPrisonErrorUI(
            message.client,
            guild,
            'Failed to Assign Role',
            `Could not assign the \`${PRISON_ROLE_NAME}\` role. Ensure my role is above it.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    /**
     * STORE ROLES FOR LATER RESTORATION
     */
    const storeKey = `${guild.id}-${targetUser.id}`;
    prisonStore.set(storeKey, previousRoles);

    /**
     * DM USER
     */
    try {
      await targetMember.user.send({
        components: [buildPrisonDMUI(guild, message.author, reason, time)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch {
      logger.error(`[Prison Prefix] Failed to DM ${targetMember.user.tag}`);
    }

    await message.reply({
      components: [
        buildPrisonSuccessUI(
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
     * SCHEDULE AUTO-RELEASE
     */
    if (time !== null) {
      setTimeout(async () => {
        try {
          const currentMember = await guild.members.fetch(targetUser.id).catch(() => null);
          if (!currentMember) return;

          // Remove prison role
          if (currentMember.roles.cache.has(prisonRole.id)) {
            await currentMember.roles.remove(prisonRole, 'Prison duration expired');
          }

          // Restore previous roles
          const savedRoles = prisonStore.get(storeKey);
          if (savedRoles && savedRoles.length > 0) {
            const restoreRoles = savedRoles.filter((roleId: string) => {
              const role = guild.roles.cache.get(roleId);
              return role && role.position < botMember.roles.highest.position;
            });

            if (restoreRoles.length > 0) {
              await currentMember.roles.add(restoreRoles, 'Roles restored after prison release');
            }
          }

          prisonStore.delete(storeKey);

          // DM the user about release
          try {
            await currentMember.user.send({
              components: [buildPrisonReleaseDMUI(guild)],
              flags: MessageFlags.IsComponentsV2,
            });
          } catch {
            // DMs might be disabled
          }

          await message.reply({
            components: [buildPrisonReleaseUI(message.client, guild, targetMember.user)],
            flags: MessageFlags.IsComponentsV2,
            allowedMentions: { parse: [] },
          });
        } catch (err) {
          logger.error(`[Prison Prefix Release] ${(err as Error).message}`);
        }
      }, time * 1000);
    }
  } catch (err) {
    logger.error(`[Prison Prefix] ${(err as Error).message}`, err);
    return message.reply({
      components: [
        buildPrisonErrorUI(
          message.client,
          guild,
          'Prison Failed',
          'Failed to imprison the member. Check my permissions and role hierarchy.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }
}
