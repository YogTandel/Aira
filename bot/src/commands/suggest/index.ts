import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/suggest/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['sug'];

export const data = new SlashCommandBuilder()
  .setName('suggest')
  .setDescription('Moderate server suggestions')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show suggestion moderation commands'))
  .addSubcommand((sub) =>
    sub
      .setName('accept')
      .setDescription('Accept a suggestion')
      .addStringOption((opt) => opt.setName('id').setDescription('Suggestion code').setRequired(true))
      .addStringOption((opt) =>
        opt.setName('reason').setDescription('Response message').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('deny')
      .setDescription('Deny a suggestion')
      .addStringOption((opt) => opt.setName('id').setDescription('Suggestion code').setRequired(true))
      .addStringOption((opt) =>
        opt.setName('reason').setDescription('Response message').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('reply')
      .setDescription('Reply to a suggestion')
      .addStringOption((opt) => opt.setName('id').setDescription('Suggestion code').setRequired(true))
      .addStringOption((opt) =>
        opt.setName('reason').setDescription('Reply message').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('delete')
      .setDescription('Delete a suggestion')
      .addStringOption((opt) => opt.setName('id').setDescription('Suggestion code').setRequired(true)),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  accept: handlers.executeAccept,
  deny: handlers.executeDeny,
  reply: handlers.executeReply,
  delete: handlers.executeDelete,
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
    buildSimpleReply(`${icons.info} Use \`/suggest ${sub}\` in the suggestion channel.`, false),
  );
}
