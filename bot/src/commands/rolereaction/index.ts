import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/rolereaction/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['rolereact'];

export const data = new SlashCommandBuilder()
  .setName('rolereaction')
  .setDescription('Reaction roles — map emoji reactions to roles')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show reaction role commands'))
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Map an emoji reaction to a role on a message')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Target message ID').setRequired(true),
      )
      .addStringOption((opt) =>
        opt.setName('emoji').setDescription('Emoji (unicode or custom)').setRequired(true),
      )
      .addRoleOption((opt) => opt.setName('role').setDescription('Role to assign').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove a reaction role mapping')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Target message ID').setRequired(true),
      )
      .addStringOption((opt) =>
        opt.setName('emoji').setDescription('Emoji to remove').setRequired(true),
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
    buildSimpleReply(`${icons.info} Use \`/rolereaction ${sub}\` for this action.`, false),
  );
}
