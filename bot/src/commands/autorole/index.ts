import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/autorole/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['join-role', 'autoroles'];

export const data = new SlashCommandBuilder()
  .setName('autorole')
  .setDescription('Automatically assign roles when members join')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show autorole commands'))
  .addSubcommand((sub) =>
    sub
      .setName('set')
      .setDescription('Set roles assigned on join (max 8)')
      .addRoleOption((opt) =>
        opt.setName('roles').setDescription('Primary role').setRequired(true),
      )
      .addRoleOption((opt) => opt.setName('role2').setDescription('Additional role'))
      .addRoleOption((opt) => opt.setName('role3').setDescription('Additional role')),
  )
  .addSubcommand((sub) => sub.setName('list').setDescription('List configured autoroles'))
  .addSubcommand((sub) => sub.setName('clear').setDescription('Remove all autoroles'));

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  set: handlers.executeSet,
  list: handlers.executeList,
  clear: handlers.executeClear,
};

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  const handler = HANDLERS[sub];
  if (handler) return handler(interaction);
  return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'help';
  const rest = args.slice(1);

  switch (sub) {
    case 'help':
      return handlers.executePrefixHelp(message);
    case 'set':
      return handlers.executePrefixSet(message, rest);
    case 'list':
      return handlers.executePrefixList(message);
    case 'clear':
      return handlers.executePrefixClear(message);
    default:
      return handlers.executePrefixHelp(message);
  }
}
