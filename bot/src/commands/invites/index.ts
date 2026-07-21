import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/invites/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['inv', 'invlb', 'inviteslb'];

export const data = new SlashCommandBuilder()
  .setName('invites')
  .setDescription('Track and manage server invite statistics')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show invite tracking commands'))
  .addSubcommand((sub) =>
    sub
      .setName('invites')
      .setDescription('View invite stats for a member')
      .addUserOption((opt) => opt.setName('member').setDescription('Member to check')),
  )
  .addSubcommand((sub) =>
    sub.setName('leaderboard').setDescription('Show top inviters in this server'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add bonus invites to a member (Administrator)')
      .addUserOption((opt) =>
        opt.setName('member').setDescription('Member').setRequired(true),
      )
      .addIntegerOption((opt) =>
        opt.setName('amount').setDescription('Amount to add').setRequired(true).setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove invites from a member (Administrator)')
      .addUserOption((opt) =>
        opt.setName('member').setDescription('Member').setRequired(true),
      )
      .addIntegerOption((opt) =>
        opt.setName('amount').setDescription('Amount to remove').setRequired(true).setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('reset').setDescription('Reset all invite data in this server (Administrator)'),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  invites: handlers.executeInvites,
  leaderboard: handlers.executeLeaderboard,
  add: handlers.executeAdd,
  remove: handlers.executeRemove,
  reset: handlers.executeReset,
};

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  const handler = HANDLERS[sub];
  if (handler) return handler(interaction);
  return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'invites';
  const rest = args.slice(1);

  switch (sub) {
    case 'help':
      return handlers.executePrefixHelp(message);
    case 'invites':
    case 'i':
      return handlers.executePrefixInvites(message, rest);
    case 'leaderboard':
    case 'lb':
      return handlers.executePrefixLeaderboard(message);
    default:
      return handlers.executePrefixInvites(message, rest);
  }
}
