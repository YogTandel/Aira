import {
  buildNoPermissionUI,
  buildNotImplementedUI,
} from '@/commands/security/antinuke/ui/PunishmentUI';

import * as add from './commands/add';
import * as help from './commands/help';
import * as remove from './commands/remove';

import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { hasWhitelistAccess } from '@/commands/security/whitelist/utils/whitelistPermission';

/**
 * SLASH STRUCTURE
 */
export const data = new SlashCommandBuilder()
  .setName('whitelist')
  .setDescription('Manage whitelist system')
  .addSubcommand((sub) => sub.setName('help').setDescription('Show whitelist help'))
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add user/role to whitelist')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(false))
      .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove user/role from whitelist')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(false))
      .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(false)),
  )
  .addSubcommand((sub) => sub.setName('view').setDescription('View whitelist'))
  .addSubcommand((sub) => sub.setName('reset').setDescription('Reset whitelist'));

/**
 * PREFIX ALIASES
 */
export const aliases = ['wl', 'wld', 'unwl', 'wlreset'];

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  /**
   * HELP (NO PERMISSION)
   */
  if (sub === 'help') return help.execute(interaction);

  /**
   * PERMISSION CHECK
   */
  const allowed = await hasWhitelistAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * ROUTING (FOR NOW → NOT IMPLEMENTED)
   */
  if (sub === 'add') return add.execute(interaction);
  if (sub === 'remove') return remove.execute(interaction);

  if (sub === 'view')
    return interaction.reply({
      ...buildNotImplementedUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });

  if (sub === 'reset')
    return interaction.reply({
      ...buildNotImplementedUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });

  return interaction.reply({
    ...buildNotImplementedUI(interaction.user),
    flags: MessageFlags.Ephemeral,
  });
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[], cmdName?: string) {
  const sub = args.shift()?.toLowerCase();

  /**
   * ALIAS ROUTING
   */
  if (cmdName === 'wl') {
    if (!sub || sub === 'help') return help.executePrefix(message);

    return add.executePrefix(message, [sub, ...args]);
  }

  if (cmdName === 'wld') {
    return handleCommand(message, 'view', args);
  }

  if (cmdName === 'unwl') {
    return remove.executePrefix(message, args);
  }

  if (cmdName === 'wlreset') {
    return handleCommand(message, 'reset', args);
  }

  /**
   * DEFAULT → HELP
   */
  if (!sub || sub === 'help') return help.executePrefix(message);

  return handleCommand(message, sub, args);
}

/**
 * SHARED HANDLER
 */
async function handleCommand(message: any, sub: string, args: string[]) {
  /**
   * PERMISSION CHECK
   */
  const allowed = await hasWhitelistAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  /**
   * ROUTING
   */
  if (sub === 'add') return add.executePrefix(message, args);
  if (sub === 'remove') return remove.executePrefix(message, args);
  if (sub === 'view') return message.reply(buildNotImplementedUI(message.author));
  if (sub === 'reset') return message.reply(buildNotImplementedUI(message.author));

  return message.reply(buildNotImplementedUI(message.author));
}
