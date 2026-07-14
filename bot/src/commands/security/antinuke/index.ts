import {
  buildNoPermissionUI,
  buildNotImplementedUI,
} from '@/commands/security/antinuke/ui/PunishmentUI';
import * as help from './commands/help';
import * as scan from './commands/scan';
import * as logs from './commands/logs';
import * as setup from './commands/setup';
import * as enable from './commands/enable';
import * as status from './commands/status';
import * as disable from './commands/disable';
import * as punishment from './commands/punishment';
import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import { hasAntinukeAccess } from '@/commands/security/antinuke/utils/antinukePermission';

export const data = new SlashCommandBuilder()
  .setName('antinuke')
  .setDescription('Advanced server security system')
  .addSubcommand((sub) => sub.setName('help').setDescription('Show antinuke help'))
  .addSubcommand((sub) =>
    sub.setName('setup').setDescription('Interactive setup with advanced configuration'),
  )
  .addSubcommand((sub) => sub.setName('enable').setDescription('Enable antinuke'))
  .addSubcommand((sub) => sub.setName('disable').setDescription('Disable antinuke'))
  .addSubcommand((sub) => sub.setName('status').setDescription('Check status'))
  .addSubcommand((sub) => sub.setName('punishment').setDescription('Set punishment'))
  .addSubcommand((sub) => sub.setName('scan').setDescription('Scan vulnerabilities'))
  .addSubcommand((sub) =>
    sub
      .setName('logs')
      .setDescription('Set antinuke log channel')
      .addChannelOption((opt) =>
        opt.setName('channel').setDescription('Select log channel').setRequired(true),
      ),
  );

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'help') return help.execute(interaction);

  const allowed = await hasAntinukeAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (sub === 'scan') return scan.execute(interaction);
  if (sub === 'logs') return logs.execute(interaction);
  if (sub === 'setup') return setup.execute(interaction);
  if (sub === 'status') return status.execute(interaction);
  if (sub === 'enable') return enable.execute(interaction);
  if (sub === 'disable') return disable.execute(interaction);
  if (sub === 'punishment') return punishment.execute(interaction);

  return interaction.reply({
    ...buildNotImplementedUI(interaction.user),
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  const sub = args.shift()?.toLowerCase();

  if (!sub || sub === 'help') return help.executePrefix(message);

  const allowed = await hasAntinukeAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  if (sub === 'scan') return scan.executePrefix(message);
  if (sub === 'setup') return setup.executePrefix(message);
  if (sub === 'status') return status.executePrefix(message);
  if (sub === 'enable') return enable.executePrefix(message);
  if (sub === 'disable') return disable.executePrefix(message);
  if (sub === 'logs') return logs.executePrefix(message, args);
  if (sub === 'punishment') return punishment.executePrefix(message);

  return message.reply(buildNotImplementedUI(message.author));
}
