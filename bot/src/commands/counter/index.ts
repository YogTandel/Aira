import { ChannelType, InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/counter/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['membercounter', 'mcounter'];

export const data = new SlashCommandBuilder()
  .setName('counter')
  .setDescription('Live voice channel counters with custom stat placeholders')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show counter commands and placeholders'))
  .addSubcommand((sub) =>
    sub
      .setName('enable')
      .setDescription('Enable a live counter on a voice channel')
      .addChannelOption((opt) =>
        opt
          .setName('channel')
          .setDescription('Voice channel to rename')
          .setRequired(true)
          .addChannelTypes(ChannelType.GuildVoice),
      )
      .addStringOption((opt) =>
        opt
          .setName('name')
          .setDescription('Template e.g. Members: {MemberCount}')
          .setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('disable')
      .setDescription('Disable counter on a channel or all channels')
      .addChannelOption((opt) =>
        opt
          .setName('channel')
          .setDescription('Voice channel (omit when using scope all)')
          .addChannelTypes(ChannelType.GuildVoice),
      )
      .addStringOption((opt) =>
        opt
          .setName('scope')
          .setDescription('Use all to remove every counter in this server')
          .addChoices({ name: 'All counters', value: 'all' }),
      ),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  enable: handlers.executeEnable,
  disable: handlers.executeDisable,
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
    case 'enable':
    case 'on':
      return handlers.executePrefixEnable(message, rest);
    case 'disable':
    case 'off':
      return handlers.executePrefixDisable(message, rest);
    default:
      return handlers.executePrefixHelp(message);
  }
}
