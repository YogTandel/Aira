import {
  buildNoPermissionUI,
  buildNotImplementedUI,
} from '@/commands/security/antinuke/ui/PunishmentUI';

import * as jail from './commands/jail';
import * as unjail from './commands/unjail';
import * as setup from './commands/setup';
import * as enable from './commands/enable';
import * as disable from './commands/disable';
import * as reset from './commands/reset';
import * as list from './commands/list';
import * as help from './commands/help';

import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { hasJailAccess } from '@/commands/security/jail/utils/jailPermission';

/**
 * SLASH STRUCTURE
 */
export const data = new SlashCommandBuilder()
  .setName('jail')
  .setDescription('Manage jail (quarantine) system')

  /**
   * CORE
   */
  .addSubcommand((sub) =>
    sub
      .setName('jail')
      .setDescription('Jail a user (quarantine them)')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('Jail a user (quarantine them)').setRequired(true),
      )
      .addStringOption((opt) => opt.setName('reason').setDescription('Reason').setRequired(false)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('unjail')
      .setDescription('Remove a user from jail')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('Remove a user from jail').setRequired(true),
      ),
  )

  /**
   * MANAGEMENT
   */
  .addSubcommand((sub) => sub.setName('setup').setDescription('Setup jail system'))
  .addSubcommand((sub) => sub.setName('enable').setDescription('Enable jail system'))
  .addSubcommand((sub) => sub.setName('disable').setDescription('Disable jail system'))
  .addSubcommand((sub) => sub.setName('reset').setDescription('Reset jail system'))
  .addSubcommand((sub) => sub.setName('list').setDescription('List jailed users'))
  .addSubcommand((sub) => sub.setName('help').setDescription('Show jail help'));

/**
 * PREFIX ALIASES
 */
export const aliases = ['quarantine', 'q', 'unjail', 'unquarantine', 'uq'];

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'help') return help.execute(interaction);

  /**
   * PERMISSION CHECK
   */
  const allowed = await hasJailAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * ROUTING
   */
  if (sub === 'jail') return jail.execute(interaction);
  if (sub === 'unjail') return unjail.execute(interaction);
  if (sub === 'setup') return setup.execute(interaction);
  if (sub === 'enable') return enable.execute(interaction);
  if (sub === 'disable') return disable.execute(interaction);
  if (sub === 'reset') return reset.execute(interaction);
  if (sub === 'list') return list.execute(interaction);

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

  if (cmdName === 'q' || cmdName === 'quarantine') {
    return jail.executePrefix(message);
  }

  if (cmdName === 'uq' || cmdName === 'unquarantine' || cmdName === 'unjail') {
    return unjail.executePrefix(message);
  }

  /**
   * DEFAULT "jail" COMMAND
   */
  if (cmdName === 'jail') {
    if (!sub || sub === 'help') return help.executePrefix(message);

    if (sub === 'setup') return setup.executePrefix(message);
    if (sub === 'enable') return enable.executePrefix(message);
    if (sub === 'disable') return disable.executePrefix(message);
    if (sub === 'reset') return reset.executePrefix(message);
    if (sub === 'list') return list.executePrefix(message);

    // fallback → jail user
    return jail.executePrefix(message);
  }

  return handleCommand(message, sub, args);
}

/**
 * 🔥 SHARED HANDLER
 */
async function handleCommand(message: any, sub: string | undefined, args: string[]) {
  const allowed = await hasJailAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  if (!sub || sub === 'help') return help.executePrefix(message);

  if (sub === 'jail') return jail.executePrefix(message);
  if (sub === 'unjail') return unjail.executePrefix(message);
  if (sub === 'setup') return setup.executePrefix(message);
  if (sub === 'enable') return enable.executePrefix(message);
  if (sub === 'disable') return disable.executePrefix(message);
  if (sub === 'reset') return reset.executePrefix(message);
  if (sub === 'list') return list.executePrefix(message);

  return message.reply(buildNotImplementedUI(message.author));
}
