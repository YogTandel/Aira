import {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandSubcommandBuilder,
} from 'discord.js';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { guildPrefixes } from '@/db/schema';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';
import { invalidateGuildPrefixCache } from '@/utils/getGuildPrefix';

import { buildPrefixHelpUI } from '@/commands/moderation/prefix/ui/HelpUI';
import { buildPrefixErrorUI } from '@/commands/moderation/prefix/ui/ErrorUI';
import { buildPrefixSuccessUI } from '@/commands/moderation/prefix/ui/SuccessUI';
import { buildPrefixResetSuccessUI } from '@/commands/moderation/prefix/ui/SuccessUI';
import { buildPrefixNoPermissionUI } from '@/commands/moderation/prefix/ui/NoPermissionUI';
import { buildPrefixCurrentUI } from '@/commands/moderation/prefix/ui/CurrentPrefixUI';

/* ── CONSTANTS ──────────────────────────────────────────────────────────── */

const MAX_PREFIX_LENGTH = 5;

/* ── HELPERS ────────────────────────────────────────────────────────────── */

/**
 * Check if the user has Manage Guild permission (or is admin/owner).
 */
function canManageGuild(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  const canManage = member.permissions.has(PermissionFlagsBits.ManageGuild);
  return isOwner || isAdmin || canManage;
}

/* ── COMMAND DATA ───────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('prefix')
  .setDescription('View or change the bot prefix for this server')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('set')
      .setDescription('Set a custom prefix for this server')
      .addStringOption((opt) =>
        opt
          .setName('prefix')
          .setDescription('The new prefix (1-5 characters)')
          .setRequired(true)
          .setMinLength(1)
          .setMaxLength(MAX_PREFIX_LENGTH),
      )
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  )
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('reset')
      .setDescription('Reset the prefix to the default')
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  )
  .addSubcommand(
    new SlashCommandSubcommandBuilder()
      .setName('show')
      .setDescription('Show the current prefix for this server')
      .addBooleanOption((opt) => opt.setName('help').setDescription('Show help information')),
  );

/* ── SLASH EXECUTE ──────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const showHelp = interaction.options.getBoolean('help');
  const subcommand = interaction.options.getSubcommand();

  /**
   * HELP
   */
  if (showHelp) {
    return interaction.reply({
      components: [buildPrefixHelpUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SHOW — no permission needed
   */
  if (subcommand === 'show') {
    const [row] = await db.select().from(guildPrefixes).where(eq(guildPrefixes.guildId, guild.id));

    const currentPrefix = row?.prefix || env.PREFIX;

    return interaction.reply({
      components: [buildPrefixCurrentUI(interaction.client, guild, currentPrefix)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK (for set/reset)
   */
  if (!canManageGuild(guild, member)) {
    return interaction.reply({
      components: [buildPrefixNoPermissionUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SET
   */
  if (subcommand === 'set') {
    const newPrefix = interaction.options.getString('prefix');

    if (!newPrefix || newPrefix.length < 1 || newPrefix.length > MAX_PREFIX_LENGTH) {
      return interaction.reply({
        components: [
          buildPrefixErrorUI(
            interaction.client,
            guild,
            'Invalid Prefix',
            `The prefix must be between 1 and ${MAX_PREFIX_LENGTH} characters long.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      });
    }

    try {
      await db
        .insert(guildPrefixes)
        .values({
          guildId: guild.id,
          prefix: newPrefix,
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: guildPrefixes.guildId,
          set: { prefix: newPrefix, updatedAt: new Date().toISOString() },
        });

      await invalidateGuildPrefixCache(guild.id);

      logger.info(
        `[Prefix] Guild ${guild.id} prefix changed to "${newPrefix}" by ${interaction.user.tag}`,
      );

      return interaction.reply({
        components: [buildPrefixSuccessUI(interaction.client, guild, newPrefix)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch (err) {
      logger.error(`[Prefix Set] ${(err as Error).message}`);
      return interaction.reply({
        components: [
          buildPrefixErrorUI(
            interaction.client,
            guild,
            'Failed to Set Prefix',
            'An error occurred while saving the prefix. Please try again.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      });
    }
  }

  /**
   * RESET
   */
  if (subcommand === 'reset') {
    try {
      await db.delete(guildPrefixes).where(eq(guildPrefixes.guildId, guild.id));

      await invalidateGuildPrefixCache(guild.id);

      logger.info(`[Prefix] Guild ${guild.id} prefix reset to default by ${interaction.user.tag}`);

      return interaction.reply({
        components: [buildPrefixResetSuccessUI(interaction.client, guild, env.PREFIX)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch (err) {
      logger.error(`[Prefix Reset] ${(err as Error).message}`);
      return interaction.reply({
        components: [
          buildPrefixErrorUI(
            interaction.client,
            guild,
            'Failed to Reset Prefix',
            'An error occurred while resetting the prefix. Please try again.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        allowedMentions: { parse: [] },
      });
    }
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
      components: [buildPrefixHelpUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SHOW — no permission needed
   */
  if (!args[0] || args[0] === 'show') {
    const [row] = await db.select().from(guildPrefixes).where(eq(guildPrefixes.guildId, guild.id));

    const currentPrefix = row?.prefix || env.PREFIX;

    return message.reply({
      components: [buildPrefixCurrentUI(message.client, guild, currentPrefix)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * PERMISSION CHECK (for set/reset)
   */
  if (!canManageGuild(guild, member)) {
    return message.reply({
      components: [buildPrefixNoPermissionUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  }

  /**
   * SET
   */
  if (args[0] === 'set') {
    const newPrefix = args[1];

    if (!newPrefix || newPrefix.length < 1 || newPrefix.length > MAX_PREFIX_LENGTH) {
      return message.reply({
        components: [
          buildPrefixErrorUI(
            message.client,
            guild,
            'Invalid Prefix',
            `Usage: \`prefix set <new prefix>\`\nThe prefix must be between 1 and ${MAX_PREFIX_LENGTH} characters long.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    try {
      await db
        .insert(guildPrefixes)
        .values({
          guildId: guild.id,
          prefix: newPrefix,
          updatedAt: new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: guildPrefixes.guildId,
          set: { prefix: newPrefix, updatedAt: new Date().toISOString() },
        });

      await invalidateGuildPrefixCache(guild.id);

      logger.info(
        `[Prefix] Guild ${guild.id} prefix changed to "${newPrefix}" by ${message.author.tag}`,
      );

      return message.reply({
        components: [buildPrefixSuccessUI(message.client, guild, newPrefix)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch (err) {
      logger.error(`[Prefix Set] ${(err as Error).message}`);
      return message.reply({
        components: [
          buildPrefixErrorUI(
            message.client,
            guild,
            'Failed to Set Prefix',
            'An error occurred while saving the prefix. Please try again.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }
  }

  /**
   * RESET
   */
  if (args[0] === 'reset') {
    try {
      await db.delete(guildPrefixes).where(eq(guildPrefixes.guildId, guild.id));

      await invalidateGuildPrefixCache(guild.id);

      logger.info(`[Prefix] Guild ${guild.id} prefix reset to default by ${message.author.tag}`);

      return message.reply({
        components: [buildPrefixResetSuccessUI(message.client, guild, env.PREFIX)],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    } catch (err) {
      logger.error(`[Prefix Reset] ${(err as Error).message}`);
      return message.reply({
        components: [
          buildPrefixErrorUI(
            message.client,
            guild,
            'Failed to Reset Prefix',
            'An error occurred while resetting the prefix. Please try again.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }
  }
}
