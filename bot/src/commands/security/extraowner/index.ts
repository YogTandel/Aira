import { SlashCommandBuilder, MessageFlags } from 'discord.js';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import * as help from '@/commands/security/extraowner/commands/help';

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
    const user = interaction.options.getUser('user');

    await db
      .insert(extraOwners)
      .values({
        guildId,
        userId: user.id,
      })
      .onConflictDoNothing();

    return interaction.reply(`✅ Added <@${user.id}> as extra owner.`);
  }

  /**
   * REMOVE
   */
  if (sub === 'remove') {
    const user = interaction.options.getUser('user');

    await db
      .delete(extraOwners)
      .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, user.id)));

    return interaction.reply(`❌ Removed <@${user.id}> from extra owners.`);
  }

  /**
   * LIST
   */
  if (sub === 'list') {
    const data = await db.select().from(extraOwners).where(eq(extraOwners.guildId, guildId));

    if (data.length === 0) {
      return interaction.reply(`No extra owners set.`);
    }

    const list = data.map((u, i) => `${i + 1}. <@${u.userId}>`).join('\n');

    return interaction.reply(`**Extra Owners:**\n${list}`);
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
    const user = message.mentions.users.first();
    if (!user) return message.reply('Mention a user.');

    await db
      .insert(extraOwners)
      .values({
        guildId,
        userId: user.id,
      })
      .onConflictDoNothing();

    return message.reply(`✅ Added <@${user.id}> as extra owner.`);
  }

  /**
   * REMOVE
   */
  if (sub === 'remove') {
    const user = message.mentions.users.first();
    if (!user) return message.reply('Mention a user.');

    await db
      .delete(extraOwners)
      .where(and(eq(extraOwners.guildId, guildId), eq(extraOwners.userId, user.id)));

    return message.reply(`❌ Removed <@${user.id}> from extra owners.`);
  }

  /**
   * LIST
   */
  if (sub === 'list') {
    const data = await db.select().from(extraOwners).where(eq(extraOwners.guildId, guildId));

    if (data.length === 0) {
      return message.reply(`No extra owners set.`);
    }

    const list = data.map((u, i) => `${i + 1}. <@${u.userId}>`).join('\n');

    return message.reply(`**Extra Owners:**\n${list}`);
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
