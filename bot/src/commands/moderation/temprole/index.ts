import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildTempRoleSuccessUI } from '@/commands/moderation/temprole/ui/SuccessUI';
import { buildTempRoleHelpUI } from '@/commands/moderation/temprole/ui/HelpUI';
import { buildTempRoleErrorUI } from '@/commands/moderation/temprole/ui/ErrorUI';
import { buildTempRoleNoPermissionUI } from '@/commands/moderation/temprole/ui/NoPermissionUI';

/* ─── TIME PARSING ─────────────────────────────────────────────────────── */

const TIME_MULTIPLIERS: Record<string, number> = {
  m: 60,
  h: 3600,
  d: 86400,
  w: 604800,
  mo: 2592000, // 30 days
};

/**
 * Parse a duration string like "10m", "1h", "2d" into seconds.
 * Also returns a human-readable label.
 */
function parseDuration(input: string): { seconds: number; label: string } | null {
  const match = input.match(/^(\d+)(m|h|d|w|mo)$/);
  if (!match) return null;

  const value = parseInt(match[1], 10);
  const unit = match[2];

  const unitLabels: Record<string, string> = {
    m: 'minute',
    h: 'hour',
    d: 'day',
    w: 'week',
    mo: 'month',
  };

  const seconds = value * TIME_MULTIPLIERS[unit];
  const label = `${value} ${unitLabels[unit]}${value === 1 ? '' : 's'}`;

  return { seconds, label };
}

/* ─── HELPERS ──────────────────────────────────────────────────────────── */

function canManageRoles(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageRoles);
  return isOwner || isAdmin || canManage;
}

/**
 * In-memory map of active temp roles.
 * Key: `${guildId}-${userId}-${roleId}`
 * Value: setTimeout ID
 */
const activeTimers = new Map<string, ReturnType<typeof setTimeout>>();

/* ─── COMMAND DATA ─────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('temprole')
  .setDescription('Temporarily assign a role to a user')
  .addUserOption((option) =>
    option.setName('user').setDescription('User to assign the role to').setRequired(true),
  )
  .addRoleOption((option) =>
    option.setName('role').setDescription('Role to temporarily assign').setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName('duration')
      .setDescription('Duration (e.g. 10m, 1h, 2d, 1w, 1mo)')
      .setRequired(true),
  )
  .addBooleanOption((option) =>
    option.setName('help').setDescription('Show help information'),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles);

/* ─── SLASH EXECUTE ────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const targetUser = interaction.options.getUser('user');
  const targetRole = interaction.options.getRole('role');
  const durationStr = interaction.options.getString('duration');
  const showHelp = interaction.options.getBoolean('help');

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildTempRoleHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return interaction.reply({
      components: [buildTempRoleNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * BOT PERMISSION CHECK
   */
  const botMember = await guild.members.fetchMe();
  if (!canManageRoles(guild, botMember)) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Bot Missing Permission',
          'I need the `Manage Roles` permission to assign roles.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PARSE DURATION
   */
  const parsed = durationStr ? parseDuration(durationStr) : null;
  if (!parsed) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Invalid Duration',
          'Use a valid duration format: `10m`, `1h`, `2d`, `1w`, `1mo`.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const { seconds, label } = parsed;

  /**
   * MAX DURATION CHECK (28 days)
   */
  if (seconds > 28 * 86400) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Duration Too Long',
          'Maximum duration is 28 days.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * VALIDATE ROLE
   */
  if (targetRole.id === guild.id) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Invalid Role',
          'You cannot assign the @everyone role.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (targetRole.managed) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Managed Role',
          'This role is managed by an integration and cannot be manually assigned.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * ROLE HIERARCHY (BOT)
   */
  if (targetRole.position >= botMember.roles.highest.position) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Role Hierarchy',
          'That role is higher than or equal to my highest role, so I cannot assign it.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * ROLE HIERARCHY (USER)
   */
  if (targetRole.position >= member.roles.highest.position) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Role Hierarchy',
          'That role is higher than or equal to your highest role.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * RESOLVE TARGET MEMBER
   */
  const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);

  if (!targetMember) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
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
   * CHECK IF ALREADY HAS ROLE
   */
  if (targetMember.roles.cache.has(targetRole.id)) {
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Already Has Role',
          'That user already has this role.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * ASSIGN THE ROLE
   */
  try {
    await targetMember.roles.add(targetRole.id, `Temporary role assigned by ${interaction.user.tag}`);

    logger.info(
      `[TempRole] ${interaction.user.tag} gave ${targetRole.name} to ${targetUser.tag} for ${label} in ${guild.name}`,
    );
  } catch (err) {
    logger.error(`[TempRole] Failed to assign role: ${(err as Error).message}`);
    return interaction.reply({
      components: [
        buildTempRoleErrorUI(
          interaction.client,
          guild,
          'Failed to Assign',
          `Could not assign the role: ${(err as Error).message}`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * SCHEDULE REMOVAL
   */
  const timerKey = `${guild.id}-${targetMember.id}-${targetRole.id}`;

  // Clear any existing timer for this exact combination
  const existing = activeTimers.get(timerKey);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(async () => {
    try {
      const guild_ = await interaction.client.guilds.fetch(guild.id).catch(() => null);
      if (!guild_) return;

      const member_ = await guild_.members.fetch(targetMember.id).catch(() => null);
      if (!member_) return;

      await member_.roles.remove(
        targetRole.id,
        `Temporary role expired (${label})`,
      );

      logger.info(
        `[TempRole] Expired: ${targetRole.name} removed from ${targetUser.tag} in ${guild.name}`,
      );
    } catch (err) {
      logger.error(`[TempRole] Failed to remove expired role: ${(err as Error).message}`);
    } finally {
      activeTimers.delete(timerKey);
    }
  }, seconds * 1000);

  activeTimers.set(timerKey, timer);

  /**
   * SUCCESS
   */
  return interaction.reply({
    components: [buildTempRoleSuccessUI(targetUser, targetRole, interaction.user, label)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/* ─── PREFIX EXECUTE ───────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const member = await guild.members.fetch(message.author.id);

  /**
   * HELP
   */
  if (args[0] === 'help' || args.length < 3) {
    return message.reply({
      components: [buildTempRoleHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return message.reply({
      components: [buildTempRoleNoPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * BOT PERMISSION CHECK
   */
  const botMember = await guild.members.fetchMe();
  if (!canManageRoles(guild, botMember)) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Bot Missing Permission',
          'I need the `Manage Roles` permission to assign roles.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * RESOLVE TARGET USER
   */
  const targetUser =
    message.mentions.users.first() ||
    (args[0] ? await message.client.users.fetch(args[0]).catch(() => null) : null);

  if (!targetUser) {
    return message.reply({
      components: [buildTempRoleHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * RESOLVE ROLE
   */
  // args[1] should be the time, but the user might mention a role
  // Find the duration in args (format like 10m, 1h, etc.)
  let durationStr: string | null = null;
  let roleInput: string | null = null;

  // Check each arg after the user mention/ID to find the duration
  for (let i = 1; i < args.length; i++) {
    if (/^\d+(m|h|d|w|mo)$/.test(args[i])) {
      durationStr = args[i];
      // Role is everything between user and duration
      const roleArgs = args.slice(1, i);
      if (roleArgs.length > 0) {
        roleInput = roleArgs.join(' ');
      }
      break;
    }
  }

  // If no separate role arg found, assume role is mentioned before duration
  if (!roleInput) {
    // For mention format: @user @role 10m
    if (message.mentions.roles.first()) {
      roleInput = message.mentions.roles.first().id;
    } else if (args[1] && !/^\d+(m|h|d|w|mo)$/.test(args[1])) {
      // Try args[1] as role ID
      roleInput = args[1];
    }
  }

  // If still no duration, assume args[1] or args[2] is duration
  if (!durationStr) {
    for (const arg of args) {
      if (/^\d+(m|h|d|w|mo)$/.test(arg)) {
        durationStr = arg;
        break;
      }
    }
  }

  if (!durationStr) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Invalid Duration',
          'Provide a duration like `10m`, `1h`, `2d`, `1w`, `1mo`.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  // Resolve role from mention, ID, or name
  let targetRole: any = message.mentions.roles.first();

  if (!targetRole && roleInput) {
    const cleanId = roleInput.replace(/[<@&>]/g, '');
    if (/^\d{17,20}$/.test(cleanId)) {
      targetRole = guild.roles.cache.get(cleanId) ?? null;
    }
    if (!targetRole) {
      targetRole =
        guild.roles.cache.find(
          (r: any) => r.name.toLowerCase() === roleInput.toLowerCase(),
        ) ?? null;
    }
  }

  if (!targetRole) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Role Not Found',
          'Could not find that role. Mention it, use its ID, or its name.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * PARSE DURATION
   */
  const parsed = parseDuration(durationStr);
  if (!parsed) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Invalid Duration',
          'Use a valid duration format: `10m`, `1h`, `2d`, `1w`, `1mo`.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const { seconds, label } = parsed;

  /**
   * MAX DURATION CHECK (28 days)
   */
  if (seconds > 28 * 86400) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Duration Too Long',
          'Maximum duration is 28 days.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * VALIDATE ROLE
   */
  if (targetRole.id === guild.id) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Invalid Role',
          'You cannot assign the @everyone role.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (targetRole.managed) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Managed Role',
          'This role is managed by an integration.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ROLE HIERARCHY (BOT)
   */
  if (targetRole.position >= botMember.roles.highest.position) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Role Hierarchy',
          'That role is higher than or equal to my highest role.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ROLE HIERARCHY (USER)
   */
  if (targetRole.position >= member.roles.highest.position) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Role Hierarchy',
          'That role is higher than or equal to your highest role.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * RESOLVE TARGET MEMBER
   */
  const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);

  if (!targetMember) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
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
   * CHECK IF ALREADY HAS ROLE
   */
  if (targetMember.roles.cache.has(targetRole.id)) {
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Already Has Role',
          'That user already has this role.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * ASSIGN THE ROLE
   */
  try {
    await targetMember.roles.add(targetRole.id, `Temporary role assigned by ${message.author.tag}`);

    logger.info(
      `[TempRole] ${message.author.tag} gave ${targetRole.name} to ${targetUser.tag} for ${label} in ${guild.name}`,
    );
  } catch (err) {
    logger.error(`[TempRole] Failed to assign role: ${(err as Error).message}`);
    return message.reply({
      components: [
        buildTempRoleErrorUI(
          message.client,
          guild,
          'Failed to Assign',
          `Could not assign the role: ${(err as Error).message}`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * SCHEDULE REMOVAL
   */
  const timerKey = `${guild.id}-${targetMember.id}-${targetRole.id}`;

  const existing = activeTimers.get(timerKey);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(async () => {
    try {
      const guild_ = await message.client.guilds.fetch(guild.id).catch(() => null);
      if (!guild_) return;

      const member_ = await guild_.members.fetch(targetMember.id).catch(() => null);
      if (!member_) return;

      await member_.roles.remove(
        targetRole.id,
        `Temporary role expired (${label})`,
      );

      logger.info(
        `[TempRole] Expired: ${targetRole.name} removed from ${targetUser.tag} in ${guild.name}`,
      );
    } catch (err) {
      logger.error(`[TempRole] Failed to remove expired role: ${(err as Error).message}`);
    } finally {
      activeTimers.delete(timerKey);
    }
  }, seconds * 1000);

  activeTimers.set(timerKey, timer);

  /**
   * SUCCESS
   */
  return message.reply({
    components: [buildTempRoleSuccessUI(targetUser, targetRole, message.author, label)],
    flags: MessageFlags.IsComponentsV2,
  });
}
