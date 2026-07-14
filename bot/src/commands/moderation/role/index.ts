import {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandSubcommandBuilder,
} from 'discord.js';

import { logger } from '@/utils/logger';
import {
  prefixReply,
  prefixEdit,
  prefixSend,
  buildPrefixPayload,
  containerToText,
} from '@/utils/prefixReply';
import { buildRoleHelpUI } from '@/commands/moderation/role/ui/HelpUI';
import { buildRoleErrorUI } from '@/commands/moderation/role/ui/ErrorUI';
import { buildRoleNoPermissionUI } from '@/commands/moderation/role/ui/NoPermissionUI';
import { buildRoleSuccessUI } from '@/commands/moderation/role/ui/SuccessUI';
import { buildRoleProgressUI } from '@/commands/moderation/role/ui/ProgressUI';
import {
  buildRoleGiveCancelUI,
  buildRoleGiveConfirmUI,
} from '@/commands/moderation/role/ui/GiveConfirmUI';
import {
  buildRoleConfigUI,
  PERMISSION_PAGES,
  TOTAL_PAGES,
  type PermissionEntry,
} from '@/commands/moderation/role/ui/ConfigUI';

/* ── HELPERS ────────────────────────────────────────────────────────────── */

function canManageRoles(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageRoles);
  return isOwner || isAdmin || canManage;
}

/**
 * Resolve a role from a string (ID, mention, or name).
 */
function resolveRoleFromString(guild: any, input: string): any | null {
  // Try mention format <@&id>
  const mentionMatch = input.match(/^<@&(\d+)>$/);
  if (mentionMatch) return guild.roles.cache.get(mentionMatch[1]) ?? null;

  // Try raw ID
  if (/^\d{17,20}$/.test(input)) return guild.roles.cache.get(input) ?? null;

  // Try by name (case-insensitive)
  return guild.roles.cache.find((r: any) => r.name.toLowerCase() === input.toLowerCase()) ?? null;
}

function roleHasAdministrator(role: any): boolean {
  return Boolean(role?.permissions?.has?.(PermissionFlagsBits.Administrator));
}

async function resolveMemberFromString(guild: any, input: string) {
  const mentionMatch = input.match(/^<@!?(\d+)>$/);
  const id = mentionMatch?.[1] ?? (/^\d{17,20}$/.test(input) ? input : null);
  if (!id) return null;
  return guild.members.cache.get(id) ?? (await guild.members.fetch(id).catch(() => null));
}

type RoleGiveCheck =
  | { ok: false; title: string; description: string }
  | { ok: true; targetMember: any; targetRole: any; needsConfirm: boolean };

function validateRoleGive(options: {
  guild: any;
  member: any;
  botMember: any;
  targetMember: any | null;
  targetRole: any | null;
}): RoleGiveCheck {
  const { guild, member, botMember, targetMember, targetRole } = options;

  if (!targetMember) {
    return { ok: false, title: 'User Not Found', description: 'That user is not in this server.' };
  }
  if (!targetRole) {
    return { ok: false, title: 'Invalid Role', description: 'Please provide a valid role.' };
  }
  if (targetRole.id === guild.id) {
    return {
      ok: false,
      title: 'Invalid Role',
      description: 'You cannot assign the @everyone role.',
    };
  }
  if (targetRole.managed) {
    return {
      ok: false,
      title: 'Managed Role',
      description: 'This role is managed by an integration and cannot be manually assigned.',
    };
  }
  if (targetRole.position >= botMember.roles.highest.position) {
    return {
      ok: false,
      title: 'Role Position',
      description: `The role \`${targetRole.name}\` must be below my highest role.`,
    };
  }
  if (
    targetRole.position >= member.roles.highest.position &&
    member.id !== guild.ownerId &&
    !member.permissions.has(PermissionFlagsBits.Administrator)
  ) {
    return {
      ok: false,
      title: 'Role Position',
      description: `The role \`${targetRole.name}\` is positioned above your highest role.`,
    };
  }
  if (targetMember.roles.cache.has(targetRole.id)) {
    return {
      ok: false,
      title: 'Already Has Role',
      description: `${targetMember} already has ${targetRole}.`,
    };
  }

  return {
    ok: true,
    targetMember,
    targetRole,
    needsConfirm: roleHasAdministrator(targetRole),
  };
}

async function giveRoleToMember(targetMember: any, targetRole: any, moderator: any) {
  await targetMember.roles.add(targetRole, `Role given by ${moderator.tag}`);
}

/**
 * Generate a short random session ID for config interactions.
 */
function generateSessionId(): string {
  return Math.random().toString(36).slice(2, 12);
}

/* ─── Config session store ──────────────────────────────────────────────── */

interface ConfigSession {
  guildId: string;
  roleId: string;
  page: number;
  userId: string;
}

const configSessions = new Map<string, ConfigSession>();

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('role')
  .setDescription('Manage server roles')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('all')
      .setDescription('Add or remove a role for every member')
      .addStringOption((opt) =>
        opt
          .setName('action')
          .setDescription('Add or remove the role')
          .setRequired(true)
          .addChoices({ name: 'Add', value: 'add' }, { name: 'Remove', value: 'remove' }),
      )
      .addRoleOption((opt) =>
        opt.setName('role').setDescription('Role to add or remove').setRequired(true),
      )
      .addStringOption((opt) =>
        opt
          .setName('type')
          .setDescription('Which members to target')
          .setRequired(true)
          .addChoices(
            { name: 'All Members (Bots + Users)', value: 'all' },
            { name: 'Only Users', value: 'users' },
            { name: 'Only Bots', value: 'bots' },
          ),
      )
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  )
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('give')
      .setDescription('Give a role to a specific user')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to give the role to').setRequired(true),
      )
      .addRoleOption((opt) =>
        opt.setName('role').setDescription('Role to give').setRequired(true),
      )
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  )
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('human')
      .setDescription('Add a role to all human members')
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to add').setRequired(true))
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  )
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('bot')
      .setDescription('Add a role to all bot members')
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to add').setRequired(true))
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  )
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('create')
      .setDescription('Create a new role')
      .addStringOption((opt) => opt.setName('name').setDescription('Role name').setRequired(true))
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  )
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('config')
      .setDescription('Configure role permissions interactively')
      .addRoleOption((opt) =>
        opt.setName('role').setDescription('Role to configure').setRequired(true),
      )
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  );

/* ── BULK ROLE ASSIGNMENT ───────────────────────────────────────────────── */

async function applyRoleToMembers(
  guild: any,
  role: any,
  action: 'add' | 'remove',
  filter: 'all' | 'users' | 'bots',
  moderator: any,
): Promise<{ success: number; failed: number }> {
  let members = guild.members.cache.filter((m: any) => !m.user.bot);

  if (filter === 'all') {
    members = guild.members.cache;
  } else if (filter === 'bots') {
    members = guild.members.cache.filter((m: any) => m.user.bot);
  }

  let success = 0;
  let failed = 0;

  // Process in chunks to avoid rate limits
  const chunkSize = 10;
  const memberArray = [...members.values()];

  for (let i = 0; i < memberArray.length; i += chunkSize) {
    const chunk = memberArray.slice(i, i + chunkSize);
    const results = await Promise.allSettled(
      chunk.map((m: any) => {
        if (action === 'add') {
          return m.roles.add(role, `Bulk role add by ${moderator.tag}`);
        }
        return m.roles.remove(role, `Bulk role remove by ${moderator.tag}`);
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') success++;
      else failed++;
    }
  }

  return { success, failed };
}

/* ── SLASH EXECUTE ──────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const subcommand = interaction.options.getSubcommand();
  const showHelp = interaction.options.getBoolean('help');

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return interaction.reply({
      components: [buildRoleNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildRoleHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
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
        buildRoleErrorUI(
          interaction.client,
          guild,
          'Bot Missing Permission',
          'I need the `Manage Roles` permission to manage roles.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  GIVE                                                                 */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'give') {
    const targetUser = interaction.options.getUser('user', true);
    const targetRole = interaction.options.getRole('role', true);
    const targetMember = await guild.members.fetch(targetUser.id).catch(() => null);

    const check = validateRoleGive({
      guild,
      member,
      botMember,
      targetMember,
      targetRole,
    });

    if (!check.ok) {
      return interaction.reply({
        components: [buildRoleErrorUI(interaction.client, guild, check.title, check.description)],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      });
    }

    const applyGive = async () => {
      await giveRoleToMember(check.targetMember, check.targetRole, interaction.user);
      return buildRoleSuccessUI(
        interaction.client,
        guild,
        'Role Given',
        `Gave ${check.targetRole} to ${check.targetMember}.`,
      );
    };

    if (!check.needsConfirm) {
      try {
        return interaction.reply({
          components: [await applyGive()],
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: { parse: [] },
        });
      } catch (err) {
        logger.error(`[Role Give] ${(err as Error).message}`);
        return interaction.reply({
          components: [
            buildRoleErrorUI(
              interaction.client,
              guild,
              'Failed',
              'Could not give that role. Check my permissions and role position.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });
      }
    }

    await interaction.reply({
      components: [
        buildRoleGiveConfirmUI(
          interaction.client,
          guild,
          check.targetMember,
          check.targetRole,
          interaction.user,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });

    const message = await interaction.fetchReply();
    let finished = false;

    const collector = message.createMessageComponentCollector({
      time: 30_000,
      filter: (i: any) =>
        i.customId === 'role_give_confirm' || i.customId === 'role_give_cancel',
    });

    collector.on('collect', async (i: any) => {
      if (i.user.id !== interaction.user.id) {
        return i.reply({
          components: [
            buildRoleErrorUI(
              interaction.client,
              guild,
              'Not Authorized',
              'Only the command executor can use this interaction.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });
      }

      if (i.customId === 'role_give_confirm') {
        finished = true;
        collector.stop('confirmed');
        await i.deferUpdate();
        try {
          await i.editReply({
            components: [await applyGive()],
            flags: MessageFlags.IsComponentsV2,
          });
        } catch (err) {
          logger.error(`[Role Give Confirm] ${(err as Error).message}`);
          await i.editReply({
            components: [
              buildRoleErrorUI(
                interaction.client,
                guild,
                'Failed',
                'Could not give that role. Check my permissions and role position.',
              ),
            ],
            flags: MessageFlags.IsComponentsV2,
          });
        }
        return;
      }

      if (i.customId === 'role_give_cancel') {
        finished = true;
        collector.stop('cancelled');
        return i.update({
          components: [buildRoleGiveCancelUI(i.client, guild)],
        });
      }
    });

    collector.on('end', async (_: any, reason: string) => {
      if (!finished && reason === 'time') {
        try {
          await interaction.editReply({
            components: [buildRoleGiveCancelUI(interaction.client, guild)],
          });
        } catch {
          // Message may already be gone
        }
      }
    });

    return;
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  ALL                                                                  */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'all') {
    const action = interaction.options.getString('action');
    const targetRole = interaction.options.getRole('role');
    const filter = interaction.options.getString('type');

    if (!targetRole) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Invalid Role',
            'Please provide a valid role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    // Role hierarchy check
    if (targetRole.position >= botMember.roles.highest.position) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Role Position',
            `The role \`${targetRole.name}\` is positioned above my highest role. I cannot ${action} it to members.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    if (
      targetRole.position >= member.roles.highest.position &&
      !member.permissions.has(PermissionFlagsBits.Administrator)
    ) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Role Position',
            `The role \`${targetRole.name}\` is positioned above your highest role.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

    // Send progress
    const memberCount =
      filter === 'all'
        ? guild.memberCount
        : filter === 'bots'
          ? guild.members.cache.filter((m: any) => m.user.bot).size
          : guild.members.cache.filter((m: any) => !m.user.bot).size;

    await interaction.editReply({
      components: [
        buildRoleProgressUI(action === 'add' ? 'Adding' : 'Removing', targetRole.name, memberCount),
      ],
      flags: MessageFlags.IsComponentsV2,
    });

    try {
      const { success, failed } = await applyRoleToMembers(
        guild,
        targetRole,
        action as 'add' | 'remove',
        filter as 'all' | 'users' | 'bots',
        interaction.user,
      );

      const actionLabel = action === 'add' ? 'Added' : 'Removed';

      return interaction.editReply({
        components: [
          buildRoleSuccessUI(
            interaction.client,
            guild,
            `${actionLabel} \`${targetRole.name}\``,
            `> **Action:** ${actionLabel}\n> **Role:** ${targetRole}\n> **Target:** ${filter}\n> **Success:** ${success}\n> **Failed:** ${failed}`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error(`[Role All] ${(err as Error).message}`);
      return interaction.editReply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Failed',
            'An error occurred while applying the role. Check my permissions and role position.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  HUMAN                                                               */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'human') {
    const targetRole = interaction.options.getRole('role');

    if (!targetRole) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Invalid Role',
            'Please provide a valid role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    if (targetRole.position >= botMember.roles.highest.position) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Role Position',
            `The role \`${targetRole.name}\` is positioned above my highest role.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

    const humans = guild.members.cache.filter((m: any) => !m.user.bot);
    await interaction.editReply({
      components: [buildRoleProgressUI('Adding', targetRole.name, humans.size)],
      flags: MessageFlags.IsComponentsV2,
    });

    try {
      let success = 0;
      let failed = 0;
      const chunkSize = 10;
      const members = [...humans.values()];

      for (let i = 0; i < members.length; i += chunkSize) {
        const chunk = members.slice(i, i + chunkSize);
        const results = await Promise.allSettled(
          chunk.map((m: any) =>
            m.roles.add(targetRole, `Bulk role add (humans) by ${interaction.user.tag}`),
          ),
        );
        for (const r of results) {
          if (r.status === 'fulfilled') success++;
          else failed++;
        }
      }

      return interaction.editReply({
        components: [
          buildRoleSuccessUI(
            interaction.client,
            guild,
            `Added \`${targetRole.name}\` to Humans`,
            `> **Role:** ${targetRole}\n> **Success:** ${success}\n> **Failed:** ${failed}`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error(`[Role Human] ${(err as Error).message}`);
      return interaction.editReply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Failed',
            'An error occurred while adding the role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  BOT                                                                  */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'bot') {
    const targetRole = interaction.options.getRole('role');

    if (!targetRole) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Invalid Role',
            'Please provide a valid role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    if (targetRole.position >= botMember.roles.highest.position) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Role Position',
            `The role \`${targetRole.name}\` is positioned above my highest role.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

    const bots = guild.members.cache.filter((m: any) => m.user.bot);
    await interaction.editReply({
      components: [buildRoleProgressUI('Adding', targetRole.name, bots.size)],
      flags: MessageFlags.IsComponentsV2,
    });

    try {
      let success = 0;
      let failed = 0;
      const chunkSize = 10;
      const members = [...bots.values()];

      for (let i = 0; i < members.length; i += chunkSize) {
        const chunk = members.slice(i, i + chunkSize);
        const results = await Promise.allSettled(
          chunk.map((m: any) =>
            m.roles.add(targetRole, `Bulk role add (bots) by ${interaction.user.tag}`),
          ),
        );
        for (const r of results) {
          if (r.status === 'fulfilled') success++;
          else failed++;
        }
      }

      return interaction.editReply({
        components: [
          buildRoleSuccessUI(
            interaction.client,
            guild,
            `Added \`${targetRole.name}\` to Bots`,
            `> **Role:** ${targetRole}\n> **Success:** ${success}\n> **Failed:** ${failed}`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err) {
      logger.error(`[Role Bot] ${(err as Error).message}`);
      return interaction.editReply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Failed',
            'An error occurred while adding the role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  CREATE                                                              */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'create') {
    const roleName = interaction.options.getString('name');

    if (!roleName || roleName.length > 100) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Invalid Name',
            'Role name must be between 1 and 100 characters.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

    try {
      const created = await guild.roles.create({
        name: roleName,
        reason: `Role created by ${interaction.user.tag}`,
        permissions: [],
      });

      return interaction.editReply({
        components: [
          buildRoleSuccessUI(
            interaction.client,
            guild,
            'Role Created',
            `> **Name:** ${roleName}\n> **Role:** ${created}\n> **ID:** \`${created.id}\``,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch (err) {
      logger.error(`[Role Create] ${(err as Error).message}`);
      return interaction.editReply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Failed to Create Role',
            'Check my permissions and try again.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  CONFIG                                                              */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'config') {
    const targetRole = interaction.options.getRole('role');

    if (!targetRole) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Invalid Role',
            'Please provide a valid role.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    if (targetRole.position >= botMember.roles.highest.position) {
      return interaction.reply({
        components: [
          buildRoleErrorUI(
            interaction.client,
            guild,
            'Role Position',
            `The role \`${targetRole.name}\` is positioned above my highest role. I cannot modify its permissions.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    const sessionId = generateSessionId();
    configSessions.set(sessionId, {
      guildId: guild.id,
      roleId: targetRole.id,
      page: 0,
      userId: interaction.user.id,
    });

    await interaction.reply({
      components: [buildRoleConfigUI(interaction.client, guild, targetRole, 0, sessionId)],
      flags: MessageFlags.IsComponentsV2,
    });

    const msg = await interaction.fetchReply();
    let finished = false;

    const collector = msg.createMessageComponentCollector({ time: 120_000 });

    collector.on('collect', async (i: any) => {
      // Only the original user
      if (i.user.id !== interaction.user.id) {
        return i.reply({
          components: [
            buildRoleErrorUI(
              interaction.client,
              guild,
              'Not Authorized',
              'Only the command executor can use this interaction.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });
      }

      const session = configSessions.get(sessionId);
      if (!session) {
        return i.update({
          components: [
            buildRoleErrorUI(
              interaction.client,
              guild,
              'Session Expired',
              'The configuration session has expired. Run the command again.',
            ),
          ],
        });
      }

      // Refresh the role object
      const currentRole = guild.roles.cache.get(session.roleId);
      if (!currentRole) {
        return i.update({
          components: [
            buildRoleErrorUI(
              interaction.client,
              guild,
              'Role Deleted',
              'The role no longer exists.',
            ),
          ],
        });
      }

      /**
       * SELECT MENU — Toggle a permission
       */
      if (i.customId === `role_cfg_sel_${sessionId}`) {
        const permKey = i.values[0];
        const pagePerms = PERMISSION_PAGES[session.page] ?? [];
        const permEntry = pagePerms.find((p: PermissionEntry) => p.key === permKey);

        if (permEntry) {
          try {
            const hasPerm = currentRole.permissions.has(permEntry.bitfield);
            await currentRole.setPermissions(
              hasPerm
                ? currentRole.permissions.remove(permEntry.bitfield)
                : currentRole.permissions.add(permEntry.bitfield),
              `Permission ${permKey} toggled ${hasPerm ? 'OFF' : 'ON'} by ${interaction.user.tag}`,
            );

            await i.update({
              components: [
                buildRoleConfigUI(interaction.client, guild, currentRole, session.page, sessionId),
              ],
            });
          } catch (err) {
            logger.error(`[Role Config Toggle] ${(err as Error).message}`);
            return i.reply({
              components: [
                buildRoleErrorUI(
                  interaction.client,
                  guild,
                  'Failed to Toggle',
                  'Could not update the permission. Check my role position.',
                ),
              ],
              flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
            });
          }
        }
        return;
      }

      /**
       * NAVIGATION BUTTONS
       */
      const navAction = i.customId.replace(`role_cfg_`, '').replace(`_${sessionId}`, '');
      let newPage = session.page;

      if (navAction === 'first') newPage = 0;
      else if (navAction === 'prev') newPage = Math.max(0, session.page - 1);
      else if (navAction === 'next') newPage = Math.min(TOTAL_PAGES - 1, session.page + 1);
      else if (navAction === 'last') newPage = TOTAL_PAGES - 1;
      else if (navAction === 'done') {
        finished = true;
        collector.stop('done');
        return i.update({
          components: [
            buildRoleSuccessUI(
              interaction.client,
              guild,
              'Configuration Saved',
              `> **Role:** ${currentRole}\n> Permissions have been updated.`,
            ),
          ],
        });
      }

      if (newPage !== session.page) {
        session.page = newPage;
        configSessions.set(sessionId, session);

        await i.update({
          components: [
            buildRoleConfigUI(interaction.client, guild, currentRole, newPage, sessionId),
          ],
        });
      }
    });

    collector.on('end', async (_: any, reason: string) => {
      // Save session data before deleting so we can render the disabled UI
      const savedRoleId = configSessions.get(sessionId)?.roleId;
      const savedPage = configSessions.get(sessionId)?.page ?? 0;
      configSessions.delete(sessionId);

      if (!finished && reason === 'time') {
        try {
          const lastRole = savedRoleId ? guild.roles.cache.get(savedRoleId) : null;
          if (lastRole) {
            await msg.edit({
              components: [
                buildRoleConfigUI(interaction.client, guild, lastRole, savedPage, sessionId, true),
              ],
            });
          }
        } catch {
          // Message might have been deleted
        }
      }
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
  if (!args[0] || args[0] === 'help') {
    return prefixReply(message, buildRoleHelpUI(message.client, guild));
  }

  /**
   * PERMISSION CHECK
   */
  if (!canManageRoles(guild, member)) {
    return prefixReply(message, buildRoleNoPermissionUI(message.client, guild));
  }

  /**
   * BOT PERMISSION CHECK
   */
  const botMember = await guild.members.fetchMe();
  if (!canManageRoles(guild, botMember)) {
    return prefixReply(
      message,
      buildRoleErrorUI(
        message.client,
        guild,
        'Bot Missing Permission',
        'I need the `Manage Roles` permission to manage roles.',
      ),
    );
  }

  const subcommand = args[0].toLowerCase();

  /* ──────────────────────────────────────────────────────────────────── */
  /*  GIVE (prefix)                                                       */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'give') {
    const userInput = args[1];
    const roleInput = args.slice(2).join(' ');

    if (!userInput || !roleInput) {
      return prefixReply(
        message,
        buildRoleErrorUI(
          message.client,
          guild,
          'Missing Arguments',
          'Usage: `role give <user> <role>`',
        ),
      );
    }

    const targetMember = await resolveMemberFromString(guild, userInput);
    const targetRole = resolveRoleFromString(guild, roleInput);

    const check = validateRoleGive({
      guild,
      member,
      botMember,
      targetMember,
      targetRole,
    });

    if (!check.ok) {
      return prefixReply(
        message,
        buildRoleErrorUI(message.client, guild, check.title, check.description),
      );
    }

    const applyGive = async () => {
      await giveRoleToMember(check.targetMember, check.targetRole, message.author);
      return buildRoleSuccessUI(
        message.client,
        guild,
        'Role Given',
        `Gave ${check.targetRole} to ${check.targetMember}.`,
      );
    };

    if (!check.needsConfirm) {
      try {
        return prefixReply(message, await applyGive());
      } catch (err) {
        logger.error(`[Role Give Prefix] ${(err as Error).message}`);
        return prefixReply(
          message,
          buildRoleErrorUI(
            message.client,
            guild,
            'Failed',
            'Could not give that role. Check my permissions and role position.',
          ),
        );
      }
    }

    const msg = await prefixSend(
      message.channel,
      buildRoleGiveConfirmUI(
        message.client,
        guild,
        check.targetMember,
        check.targetRole,
        message.author,
      ),
    );

    let finished = false;
    const collector = msg.createMessageComponentCollector({
      time: 30_000,
      filter: (i: any) =>
        i.customId === 'role_give_confirm' || i.customId === 'role_give_cancel',
    });

    collector.on('collect', async (i: any) => {
      if (i.user.id !== message.author.id) {
        return i.reply({
          components: [
            buildRoleErrorUI(
              message.client,
              guild,
              'Not Authorized',
              'Only the command executor can use this interaction.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });
      }

      if (i.customId === 'role_give_confirm') {
        finished = true;
        collector.stop('confirmed');
        await i.deferUpdate();
        try {
          await prefixEdit(msg, await applyGive());
        } catch (err) {
          logger.error(`[Role Give Prefix Confirm] ${(err as Error).message}`);
          await prefixEdit(
            msg,
            buildRoleErrorUI(
              message.client,
              guild,
              'Failed',
              'Could not give that role. Check my permissions and role position.',
            ),
          );
        }
        return;
      }

      if (i.customId === 'role_give_cancel') {
        finished = true;
        collector.stop('cancelled');
        return i.update({
          components: [buildRoleGiveCancelUI(i.client, guild)],
        });
      }
    });

    collector.on('end', async (_: any, reason: string) => {
      if (!finished && reason === 'time') {
        try {
          await prefixEdit(msg, buildRoleGiveCancelUI(message.client, guild));
        } catch {
          // Message may already be gone
        }
      }
    });
    return;
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  ALL (prefix)                                                        */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'all') {
    // role all <add|remove> <role> <all|users|bots>
    const action = args[1]?.toLowerCase();
    const roleInput = args[2];
    const filter = args[3]?.toLowerCase();

    if (!action || !['add', 'remove'].includes(action)) {
      return prefixReply(
        message,
        buildRoleErrorUI(
          message.client,
          guild,
          'Invalid Action',
          'Usage: `role all <add|remove> <role> <all|users|bots>`',
        ),
      );
    }

    if (!roleInput) {
      return prefixReply(
        message,
        buildRoleErrorUI(message.client, guild, 'Missing Role', 'Please specify a role.'),
      );
    }

    const targetRole = resolveRoleFromString(guild, roleInput);
    if (!targetRole) {
      return prefixReply(
        message,
        buildRoleErrorUI(message.client, guild, 'Invalid Role', 'Could not find that role.'),
      );
    }

    const validFilter = filter && ['all', 'users', 'bots'].includes(filter) ? filter : 'all';

    if (targetRole.position >= botMember.roles.highest.position) {
      return prefixReply(
        message,
        buildRoleErrorUI(
          message.client,
          guild,
          'Role Position',
          `The role \`${targetRole.name}\` is above my highest role.`,
        ),
      );
    }

    const msg = await prefixReply(
      message,
      buildRoleProgressUI(
        action === 'add' ? 'Adding' : 'Removing',
        targetRole.name,
        guild.memberCount,
      ),
    );

    try {
      const { success, failed } = await applyRoleToMembers(
        guild,
        targetRole,
        action as 'add' | 'remove',
        validFilter as 'all' | 'users' | 'bots',
        message.author,
      );

      const actionLabel = action === 'add' ? 'Added' : 'Removed';

      await prefixEdit(
        msg,
        buildRoleSuccessUI(
          message.client,
          guild,
          `${actionLabel} \`${targetRole.name}\``,
          `> **Action:** ${actionLabel}\n> **Role:** ${targetRole}\n> **Target:** ${validFilter}\n> **Success:** ${success}\n> **Failed:** ${failed}`,
        ),
      );
    } catch (err) {
      logger.error(`[Role All Prefix] ${(err as Error).message}`);
      await prefixEdit(
        msg,
        buildRoleErrorUI(message.client, guild, 'Failed', 'An error occurred.'),
      );
    }
    return;
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  HUMAN (prefix)                                                      */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'human') {
    const roleInput = args[1];
    if (!roleInput) {
      return message.reply({
        components: [
          buildRoleErrorUI(message.client, guild, 'Missing Role', 'Usage: `role human <role>`'),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const targetRole = resolveRoleFromString(guild, roleInput);
    if (!targetRole) {
      return prefixReply(
        message,
        buildRoleErrorUI(message.client, guild, 'Invalid Role', 'Could not find that role.'),
      );
    }

    if (targetRole.position >= botMember.roles.highest.position) {
      return prefixReply(
        message,
        buildRoleErrorUI(
          message.client,
          guild,
          'Role Position',
          `The role \`${targetRole.name}\` is above my highest role.`,
        ),
      );
    }

    const humans = guild.members.cache.filter((m: any) => !m.user.bot);
    const progressMsg = await prefixReply(
      message,
      buildRoleProgressUI('Adding', targetRole.name, humans.size),
    );

    try {
      let success = 0;
      let failed = 0;
      const chunkSize = 10;
      const members = [...humans.values()];

      for (let i = 0; i < members.length; i += chunkSize) {
        const chunk = members.slice(i, i + chunkSize);
        const results = await Promise.allSettled(
          chunk.map((m: any) =>
            m.roles.add(targetRole, `Bulk role add (humans) by ${message.author.tag}`),
          ),
        );
        for (const r of results) {
          if (r.status === 'fulfilled') success++;
          else failed++;
        }
      }

      await prefixEdit(
        progressMsg,
        buildRoleSuccessUI(
          message.client,
          guild,
          `Added \`${targetRole.name}\` to Humans`,
          `> **Role:** ${targetRole}\n> **Success:** ${success}\n> **Failed:** ${failed}`,
        ),
      );
    } catch (err) {
      logger.error(`[Role Human Prefix] ${(err as Error).message}`);
      await prefixEdit(
        progressMsg,
        buildRoleErrorUI(message.client, guild, 'Failed', 'An error occurred.'),
      );
    }
    return;
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  BOT (prefix)                                                        */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'bot') {
    const roleInput = args[1];
    if (!roleInput) {
      return prefixReply(
        message,
        buildRoleErrorUI(message.client, guild, 'Missing Role', 'Usage: `role bot <role>`'),
      );
    }

    const targetRole = resolveRoleFromString(guild, roleInput);
    if (!targetRole) {
      return prefixReply(
        message,
        buildRoleErrorUI(message.client, guild, 'Invalid Role', 'Could not find that role.'),
      );
    }

    if (targetRole.position >= botMember.roles.highest.position) {
      return prefixReply(
        message,
        buildRoleErrorUI(
          message.client,
          guild,
          'Role Position',
          `The role \`${targetRole.name}\` is above my highest role.`,
        ),
      );
    }

    const bots = guild.members.cache.filter((m: any) => m.user.bot);
    const progressMsg = await prefixReply(
      message,
      buildRoleProgressUI('Adding', targetRole.name, bots.size),
    );

    try {
      let success = 0;
      let failed = 0;
      const chunkSize = 10;
      const members = [...bots.values()];

      for (let i = 0; i < members.length; i += chunkSize) {
        const chunk = members.slice(i, i + chunkSize);
        const results = await Promise.allSettled(
          chunk.map((m: any) =>
            m.roles.add(targetRole, `Bulk role add (bots) by ${message.author.tag}`),
          ),
        );
        for (const r of results) {
          if (r.status === 'fulfilled') success++;
          else failed++;
        }
      }

      await prefixEdit(
        progressMsg,
        buildRoleSuccessUI(
          message.client,
          guild,
          `Added \`${targetRole.name}\` to Bots`,
          `> **Role:** ${targetRole}\n> **Success:** ${success}\n> **Failed:** ${failed}`,
        ),
      );
    } catch (err) {
      logger.error(`[Role Bot Prefix] ${(err as Error).message}`);
      await prefixEdit(
        progressMsg,
        buildRoleErrorUI(message.client, guild, 'Failed', 'An error occurred.'),
      );
    }
    return;
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  CREATE (prefix)                                                     */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'create') {
    const roleName = args.slice(1).join(' ');
    if (!roleName || roleName.length > 100) {
      return prefixReply(
        message,
        buildRoleErrorUI(
          message.client,
          guild,
          'Invalid Name',
          'Usage: `role create <name>` (max 100 characters)',
        ),
      );
    }

    try {
      const created = await guild.roles.create({
        name: roleName,
        reason: `Role created by ${message.author.tag}`,
        permissions: [],
      });

      return prefixReply(
        message,
        buildRoleSuccessUI(
          message.client,
          guild,
          'Role Created',
          `> **Name:** ${roleName}\n> **Role:** ${created}\n> **ID:** \`${created.id}\``,
        ),
      );
    } catch (err) {
      logger.error(`[Role Create Prefix] ${(err as Error).message}`);
      return prefixReply(
        message,
        buildRoleErrorUI(message.client, guild, 'Failed', 'Could not create the role.'),
      );
    }
  }

  /* ──────────────────────────────────────────────────────────────────── */
  /*  CONFIG (prefix)                                                     */
  /* ──────────────────────────────────────────────────────────────────── */

  if (subcommand === 'config') {
    const roleInput = args[1];
    if (!roleInput) {
      return message.reply({
        components: [
          buildRoleErrorUI(message.client, guild, 'Missing Role', 'Usage: `role config <role>`'),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const targetRole = resolveRoleFromString(guild, roleInput);
    if (!targetRole) {
      return message.reply({
        components: [
          buildRoleErrorUI(message.client, guild, 'Invalid Role', 'Could not find that role.'),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (targetRole.position >= botMember.roles.highest.position) {
      return message.reply({
        components: [
          buildRoleErrorUI(
            message.client,
            guild,
            'Role Position',
            `The role \`${targetRole.name}\` is positioned above my highest role.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const sessionId = generateSessionId();
    configSessions.set(sessionId, {
      guildId: guild.id,
      roleId: targetRole.id,
      page: 0,
      userId: message.author.id,
    });

    // For prefix, extract action rows from the container (Messages API can't use type 17)
    const configPayload = buildPrefixPayload(
      buildRoleConfigUI(message.client, guild, targetRole, 0, sessionId),
    );
    const msg = await message.reply(configPayload);

    let finished = false;

    const collector = msg.createMessageComponentCollector({ time: 120_000 });

    collector.on('collect', async (i: any) => {
      if (i.user.id !== message.author.id) {
        return i.reply({
          components: [
            buildRoleErrorUI(
              message.client,
              guild,
              'Not Authorized',
              'Only the command executor can use this interaction.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });
      }

      const session = configSessions.get(sessionId);
      if (!session) {
        return i.update({
          components: [
            buildRoleErrorUI(message.client, guild, 'Session Expired', 'Run the command again.'),
          ],
        });
      }

      const currentRole = guild.roles.cache.get(session.roleId);
      if (!currentRole) {
        return i.update({
          components: [
            buildRoleErrorUI(message.client, guild, 'Role Deleted', 'The role no longer exists.'),
          ],
        });
      }

      // Select menu — toggle permission
      if (i.customId === `role_cfg_sel_${sessionId}`) {
        const permKey = i.values[0];
        const pagePerms = PERMISSION_PAGES[session.page] ?? [];
        const permEntry = pagePerms.find((p: PermissionEntry) => p.key === permKey);

        if (permEntry) {
          try {
            const hasPerm = currentRole.permissions.has(permEntry.bitfield);
            await currentRole.setPermissions(
              hasPerm
                ? currentRole.permissions.remove(permEntry.bitfield)
                : currentRole.permissions.add(permEntry.bitfield),
              `Permission ${permKey} toggled ${hasPerm ? 'OFF' : 'ON'} by ${message.author.tag}`,
            );

            await i.update({
              components: [
                buildRoleConfigUI(message.client, guild, currentRole, session.page, sessionId),
              ],
            });
          } catch (err) {
            logger.error(`[Role Config Prefix Toggle] ${(err as Error).message}`);
            return i.reply({
              components: [
                buildRoleErrorUI(
                  message.client,
                  guild,
                  'Failed to Toggle',
                  'Could not update the permission.',
                ),
              ],
              flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
            });
          }
        }
        return;
      }

      // Navigation buttons
      const navAction = i.customId.replace(`role_cfg_`, '').replace(`_${sessionId}`, '');
      let newPage = session.page;

      if (navAction === 'first') newPage = 0;
      else if (navAction === 'prev') newPage = Math.max(0, session.page - 1);
      else if (navAction === 'next') newPage = Math.min(TOTAL_PAGES - 1, session.page + 1);
      else if (navAction === 'last') newPage = TOTAL_PAGES - 1;
      else if (navAction === 'done') {
        finished = true;
        collector.stop('done');
        return i.update({
          components: [
            buildRoleSuccessUI(
              message.client,
              guild,
              'Configuration Saved',
              `> **Role:** ${currentRole}\n> Permissions have been updated.`,
            ),
          ],
        });
        // Note: i.update uses the Interaction API, so ContainerBuilders work here
      }

      if (newPage !== session.page) {
        session.page = newPage;
        configSessions.set(sessionId, session);

        await i.update({
          components: [buildRoleConfigUI(message.client, guild, currentRole, newPage, sessionId)],
        });
      }
    });

    collector.on('end', async (_: any, reason: string) => {
      // Save session data before deleting so we can render the disabled UI
      const savedRoleId = configSessions.get(sessionId)?.roleId;
      const savedPage = configSessions.get(sessionId)?.page ?? 0;
      configSessions.delete(sessionId);

      if (!finished && reason === 'time') {
        try {
          const lastRole = savedRoleId ? guild.roles.cache.get(savedRoleId) : null;
          if (lastRole) {
            await prefixEdit(
              msg,
              buildRoleConfigUI(message.client, guild, lastRole, savedPage, sessionId, true),
            );
          }
        } catch {
          // Message might have been deleted
        }
      }
    });
    return;
  }

  // Unknown subcommand
  return prefixReply(message, buildRoleHelpUI(message.client, guild));
}
