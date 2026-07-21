import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/rolebutton/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['btnreact'];

export const data = new SlashCommandBuilder()
  .setName('rolebutton')
  .setDescription('Role buttons — toggle roles via emoji buttons')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show role button commands'))
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add a role button to a bot message')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Bot message ID').setRequired(true),
      )
      .addStringOption((opt) =>
        opt.setName('emoji').setDescription('Button emoji').setRequired(true),
      )
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to toggle').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove a role button')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Message ID').setRequired(true),
      )
      .addStringOption((opt) =>
        opt.setName('emoji').setDescription('Button emoji key').setRequired(true),
      ),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  add: handlers.executeAdd,
  remove: handlers.executeRemove,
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
    buildSimpleReply(`${icons.info} Use \`/rolebutton ${sub}\` for this action.`, false),
  );
}
