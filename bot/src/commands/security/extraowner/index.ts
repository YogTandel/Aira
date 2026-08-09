import { SlashCommandBuilder, MessageFlags, InteractionContextType } from 'discord.js';

import { db } from '@/db';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

import * as add from '@/commands/security/extraowner/commands/add';
import * as help from '@/commands/security/extraowner/commands/help';
import * as list from '@/commands/security/extraowner/commands/list';
import * as reset from '@/commands/security/extraowner/commands/reset';
import * as remove from '@/commands/security/extraowner/commands/remove';

import { env } from '@/config/env';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { buildExtraOwnerCooldownUI } from '@/commands/security/extraowner/ui/CooldownUI';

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
  .addSubcommand((sub) => sub.setName('reset').setDescription('Remove all extra owners'))
  .setContexts(InteractionContextType.Guild);

/**
 * PREFIX ALIASES
 */
export const aliases = ['eo'];

/**
 * COOLDOWN SYSTEM
 */
const cooldown = new Map<string, number>();
const COOLDOWN_TIME = 10_000;

function checkCooldown(userId: string) {
  const now = Date.now();
  const last = cooldown.get(userId);

  if (last && now - last < COOLDOWN_TIME) {
    return Math.ceil((COOLDOWN_TIME - (now - last)) / 1000);
  }

  cooldown.set(userId, now);
  return null;
}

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
  const sub = interaction.options.getSubcommand();

  /**
   * HELP (NO COOLDOWN)
   */
  if (sub === 'help') {
    return help.execute(interaction);
  }

  /**
   * COOLDOWN
   */
  const cd = checkCooldown(interaction.user.id);
  if (cd) {
    return interaction.reply({
      components: [buildExtraOwnerCooldownUI(interaction.client, interaction.user, cd)],
      flags: MessageFlags.IsComponentsV2,
    });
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

  if (sub === 'add') return add.execute(interaction);
  if (sub === 'remove') return remove.execute(interaction);
  if (sub === 'list') return list.execute(interaction);
  if (sub === 'reset') return reset.execute(interaction);
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const sub = args.shift()?.toLowerCase();

  /**
   * HELP (NO COOLDOWN)
   */
  if (!sub || sub === 'help') {
    return help.executePrefix(message);
  }

  /**
   * COOLDOWN
   */
  const cd = checkCooldown(message.author.id);
  if (cd) {
    return message.reply({
      components: [buildExtraOwnerCooldownUI(message.client, message.author, cd)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * PERMISSION CHECK
   */
  if (!(await hasAccess(guild, message.author.id))) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  if (sub === 'add') return add.executePrefix(message);
  if (sub === 'remove') return remove.executePrefix(message);
  if (sub === 'list') return list.executePrefix(message);
  if (sub === 'reset') return reset.executePrefix(message);

  return message.reply(`Usage: eo <add|remove|list|reset>`);
}
