import { SlashCommandBuilder, MessageFlags } from 'discord.js';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import * as add from '@/commands/security/extraowner/commands/add';
import * as help from '@/commands/security/extraowner/commands/help';
import * as list from '@/commands/security/extraowner/commands/list';
import * as remove from '@/commands/security/extraowner/commands/remove';

import { env } from '@/config/env';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';

/**
 * SLASH STRUCTURE
 */
export const data = new SlashCommandBuilder()
  .setName('extraowner')
  .setDescription('Manage extra owners')
  .addSubcommand((sub) => sub.setName('help').setDescription('Show extra owner help menu'))
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add a user as extra owner')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove extra owner')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName('list').setDescription('List extra owners'))
  .addSubcommand((sub) => sub.setName('reset').setDescription('Remove all extra owners'));

/**
 * PREFIX ALIASES
 */
export const aliases = ['eo'];

/**
 * PERMISSION CHECK
 */
async function hasAccess(guild: any, userId: string) {
  if (guild.ownerId === userId) return true;
  if (env.DEVS_IDS.includes(userId)) return true;

  const existing = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guild.id), eq(extraOwners.userId, userId)))
    .limit(1);

  return existing.length > 0;
}

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const guildId = guild.id;
  const sub = interaction.options.getSubcommand();

  /**
   * HELP (public)
   */
  if (sub === 'help') {
    return help.execute(interaction);
  }

  /**
   * PERMISSION CHECK
   */
  if (!(await hasAccess(guild, interaction.user.id))) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * ADD
   */
  if (sub === 'add') {
    return add.execute(interaction);
  }

  /**
   * REMOVE
   */
  if (sub === 'remove') {
    return remove.execute(interaction);
  }

  /**
   * LIST
   */
  if (sub === 'list') {
    return list.execute(interaction);
  }

  /**
   * RESET
   */
  if (sub === 'reset') {
    await db.delete(extraOwners).where(eq(extraOwners.guildId, guildId));

    return interaction.reply(`♻️ All extra owners removed.`);
  }
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const guildId = guild.id;

  const sub = args.shift()?.toLowerCase();

  /**
   * HELP (public)
   */
  if (!sub || sub === 'help') {
    return help.executePrefix(message);
  }

  /**
   * PERMISSION CHECK
   */
  if (!(await hasAccess(guild, message.author.id))) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  /**
   * ADD
   */
  if (sub === 'add') {
    return add.executePrefix(message);
  }

  /**
   * REMOVE
   */
  if (sub === 'remove') {
    return remove.executePrefix(message);
  }

  /**
   * LIST
   */
  if (sub === 'list') {
    return list.executePrefix(message);
  }

  /**
   * RESET
   */
  if (sub === 'reset') {
    await db.delete(extraOwners).where(eq(extraOwners.guildId, guildId));

    return message.reply(`♻️ All extra owners removed.`);
  }

  return message.reply(`Usage: eo <add|remove|list|reset>`);
}
