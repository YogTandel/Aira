import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { TICKET_ALIASES } from '@/commands/ticket/aliases';
import * as add from '@/commands/ticket/commands/add';
import * as close from '@/commands/ticket/commands/close';
import * as deleteCmd from '@/commands/ticket/commands/delete';
import * as deletePanelCmd from '@/commands/ticket/commands/deletePanel';
import * as help from '@/commands/ticket/commands/help';
import * as leaderboard from '@/commands/ticket/commands/leaderboard';
import * as naming from '@/commands/ticket/commands/naming';
import * as panel from '@/commands/ticket/commands/panel';
import * as remove from '@/commands/ticket/commands/remove';
import * as rename from '@/commands/ticket/commands/rename';
import * as settings from '@/commands/ticket/commands/settings';
import * as setup from '@/commands/ticket/commands/setup';
import * as stats from '@/commands/ticket/commands/stats';
import * as transcript from '@/commands/ticket/commands/transcript';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = [...TICKET_ALIASES];

export const data = new SlashCommandBuilder()
  .setName('ticket')
  .setDescription('Main ticket command group')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) =>
    sub.setName('help').setDescription('Show ticket system help and available commands'),
  )
  .addSubcommand((sub) => sub.setName('setup').setDescription('Start panel setup workflow'))
  .addSubcommand((sub) =>
    sub
      .setName('panel')
      .setDescription('Send or resend the ticket panel (embed + dropdown/buttons)'),
  )
  .addSubcommand((sub) => sub.setName('settings').setDescription('Manage existing panels'))
  .addSubcommand((sub) =>
    sub
      .setName('delete-panel')
      .setDescription('Delete a ticket panel by name')
      .addStringOption((opt) =>
        opt
          .setName('name')
          .setDescription('Panel name (from setup)')
          .setRequired(true)
          .setAutocomplete(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add user/role to ticket (in-ticket only)')
      .addMentionableOption((opt) =>
        opt.setName('target').setDescription('User or role to add').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove user/role from ticket (in-ticket only)')
      .addMentionableOption((opt) =>
        opt.setName('target').setDescription('User or role to remove').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('close')
      .setDescription('Close ticket (in-ticket only) — sends transcript card + HTML download'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('rename')
      .setDescription('Rename ticket channel (in-ticket only)')
      .addStringOption((opt) =>
        opt.setName('name').setDescription('New channel name').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('delete')
      .setDescription(
        'Delete ticket channel (in-ticket only) - transcript already sent on close',
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('transcript')
      .setDescription(
        'Generate ticket transcript - works anytime, sends based on who requests it',
      ),
  )
  .addSubcommand((sub) => sub.setName('stats').setDescription('Show ticket statistics'))
  .addSubcommand((sub) => sub.setName('leaderboard').setDescription('Show ticket leaderboard'))
  .addSubcommand((sub) =>
    sub.setName('naming').setDescription('Configure ticket channel naming format'),
  );

const HANDLERS: Record<string, (interaction: any) => Promise<unknown>> = {
  help: help.execute,
  setup: setup.execute,
  panel: panel.execute,
  settings: settings.execute,
  'delete-panel': deletePanelCmd.execute,
  add: add.execute,
  remove: remove.execute,
  close: close.execute,
  rename: rename.execute,
  delete: deleteCmd.execute,
  transcript: transcript.execute,
  stats: stats.execute,
  leaderboard: leaderboard.execute,
  naming: naming.execute,
};

export async function autocomplete(interaction: any) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'delete-panel') {
    return deletePanelCmd.autocomplete(interaction);
  }
  return interaction.respond([]);
}

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  const handler = HANDLERS[sub];
  if (handler) return handler(interaction);
  return interaction.reply(
    buildSimpleReply(`${icons.cross} Unknown ticket subcommand.`, true),
  );
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'help';
  const rest = args.slice(1);

  if (sub === 'help') return help.executePrefix(message);
  if (sub === 'setup') return setup.executePrefix(message);

  if (sub === 'add' && message.mentions.users.size) {
    return message.reply(
      buildSimpleReply(`${icons.info} Use \`/ticket add target:@user\` in the ticket channel.`),
    );
  }

  if (sub === 'rename' && rest[0]) {
    return message.reply(
      buildSimpleReply(`${icons.info} Use \`/ticket rename name:${rest.join('-')}\` in the ticket channel.`),
    );
  }

  const slashHint = rest.length ? ` ${rest.join(' ')}` : '';
  return message.reply(
    buildSimpleReply(`${icons.info} Use \`/ticket ${sub}${slashHint}\` for this action.`),
  );
}
