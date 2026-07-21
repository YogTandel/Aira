import { ChannelType, InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/setsuggest/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['suggest-channel', 'suggest-config'];

export const data = new SlashCommandBuilder()
  .setName('setsuggest')
  .setDescription('Configure the suggestion system')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show suggestion setup commands'))
  .addSubcommand((sub) =>
    sub
      .setName('channel')
      .setDescription('Set the suggestions channel')
      .addChannelOption((opt) =>
        opt
          .setName('channel')
          .setDescription('Suggestions channel')
          .setRequired(true)
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('config')
      .setDescription('Enable or disable suggestions')
      .addBooleanOption((opt) =>
        opt.setName('enabled').setDescription('Enable suggestions').setRequired(true),
      ),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  channel: handlers.executeChannel,
  config: handlers.executeConfig,
};

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  const handler = HANDLERS[sub];
  if (handler) return handler(interaction);
  return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'help';
  if (sub === 'help') return handlers.executePrefixHelp(message);
  return message.reply(
    buildSimpleReply(`${icons.info} Use \`/setsuggest ${sub}\` for setup.`, false),
  );
}
