import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/roleselect/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['selectreact'];

export const data = new SlashCommandBuilder()
  .setName('roleselect')
  .setDescription('Role select menu — toggle roles via dropdown')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show role select commands'))
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add a role option to a select panel')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Bot message ID').setRequired(true),
      )
      .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(true))
      .addStringOption((opt) =>
        opt.setName('label').setDescription('Menu label').setRequired(true),
      )
      .addStringOption((opt) => opt.setName('description').setDescription('Option description')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove a role option')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Message ID').setRequired(true),
      )
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to remove').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('save')
      .setDescription('Apply select menu to the message')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Message ID').setRequired(true),
      ),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  add: handlers.executeAdd,
  remove: handlers.executeRemove,
  save: handlers.executeSave,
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
    buildSimpleReply(`${icons.info} Use \`/roleselect ${sub}\` for this action.`, false),
  );
}
