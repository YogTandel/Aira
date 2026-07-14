import {
  buildNoPermissionUI,
  buildNotImplementedUI,
} from '@/commands/security/antinuke/ui/PunishmentUI';

import * as log from './commands/log';
import * as jail from './commands/jail';
import * as list from './commands/list';
import * as help from './commands/help';
import * as setup from './commands/setup';
import * as reset from './commands/reset';
import * as unjail from './commands/unjail';
import * as enable from './commands/enable';
import * as disable from './commands/disable';

import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { hasJailAccess } from '@/commands/security/jail/utils/jailPermission';

import { checkCooldown } from '@/commands/security/jail/utils/cooldown';
import { buildCooldownUI } from '@/commands/security/jail/ui/CooldownUI';

/**
 * SLASH STRUCTURE
 */
export const data = new SlashCommandBuilder()
  .setName('jail')
  .setDescription('Manage jail (quarantine) system')

  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Jail a user')
      .addUserOption((opt) => opt.setName('user').setDescription('User to jail').setRequired(true))
      .addStringOption((opt) => opt.setName('reason').setDescription('Reason').setRequired(false)),
  )

  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove a user from jail')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to unjail').setRequired(true),
      ),
  )

  .addSubcommand((sub) => sub.setName('setup').setDescription('Setup jail system'))
  .addSubcommand((sub) => sub.setName('enable').setDescription('Enable jail system'))
  .addSubcommand((sub) => sub.setName('disable').setDescription('Disable jail system'))
  .addSubcommand((sub) => sub.setName('reset').setDescription('Reset jail system'))
  .addSubcommand((sub) => sub.setName('list').setDescription('List jailed users'))
  .addSubcommand((sub) => sub.setName('help').setDescription('Show jail help'))
  .addSubcommand((sub) =>
    sub
      .setName('log')
      .setDescription('Configure jail logs')
      .addStringOption((opt) =>
        opt
          .setName('action')
          .setDescription('Action')
          .setRequired(true)
          .addChoices(
            { name: 'set', value: 'set' },
            { name: 'disable', value: 'disable' },
            { name: 'status', value: 'status' },
          ),
      )
      .addChannelOption((opt) =>
        opt.setName('channel').setDescription('Log channel').setRequired(false),
      ),
  );

/**
 * PREFIX ALIASES
 */
export const aliases = ['quarantine', 'q', 'unjail', 'unquarantine', 'uq'];

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  const cd = checkCooldown(interaction.user.id);

  if (!cd.allowed) {
    return interaction.reply({
      components: [buildCooldownUI(interaction.client, cd.remaining)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const sub = interaction.options.getSubcommand();

  if (sub === 'help') return help.execute(interaction);

  const allowed = await hasJailAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (sub === 'add') return jail.execute(interaction);
  if (sub === 'remove') return unjail.execute(interaction);

  if (sub === 'log') return log.execute(interaction);
  if (sub === 'list') return list.execute(interaction);
  if (sub === 'setup') return setup.execute(interaction);
  if (sub === 'reset') return reset.execute(interaction);
  if (sub === 'enable') return enable.execute(interaction);
  if (sub === 'disable') return disable.execute(interaction);

  return interaction.reply({
    ...buildNotImplementedUI(interaction.user),
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[], cmdName?: string) {
  const cd = checkCooldown(message.author.id);

  if (!cd.allowed) {
    return message.reply({
      components: [buildCooldownUI(message.client, cd.remaining)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const sub = args.shift()?.toLowerCase();

  const allowed = await hasJailAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  if (cmdName === 'q' || cmdName === 'quarantine') {
    return jail.executePrefix(message);
  }

  if (cmdName === 'uq' || cmdName === 'unquarantine' || cmdName === 'unjail') {
    return unjail.executePrefix(message);
  }

  if (cmdName === 'jail') {
    if (!sub) return help.executePrefix(message);

    if (sub === 'help') return help.executePrefix(message);

    if (sub === 'add') return jail.executePrefix(message);
    if (sub === 'remove') return unjail.executePrefix(message);

    if (sub === 'list') return list.executePrefix(message);
    if (sub === 'setup') return setup.executePrefix(message);
    if (sub === 'reset') return reset.executePrefix(message);
    if (sub === 'enable') return enable.executePrefix(message);
    if (sub === 'disable') return disable.executePrefix(message);
    if (sub === 'log') return log.executePrefix(message, args);

    return jail.executePrefix(message);
  }

  return handleCommand(message, sub, args);
}

/**
 * SHARED HANDLER
 */
async function handleCommand(message: any, sub: string | undefined, args: string[]) {
  if (!sub || sub === 'help') return help.executePrefix(message);

  if (sub === 'add') return jail.executePrefix(message);
  if (sub === 'remove') return unjail.executePrefix(message);

  if (sub === 'list') return list.executePrefix(message);
  if (sub === 'setup') return setup.executePrefix(message);
  if (sub === 'reset') return reset.executePrefix(message);
  if (sub === 'enable') return enable.executePrefix(message);
  if (sub === 'disable') return disable.executePrefix(message);
  if (sub === 'log') return log.executePrefix(message, args);

  return message.reply(buildNotImplementedUI(message.author));
}
