import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/giveaway/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['gw', 'gstart', 'gcreate'];

export const data = new SlashCommandBuilder()
  .setName('giveaway')
  .setDescription('Create and manage server giveaways')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show giveaway commands'))
  .addSubcommand((sub) =>
    sub
      .setName('create')
      .setDescription('Start a giveaway in this channel')
      .addIntegerOption((opt) =>
        opt.setName('winners').setDescription('Number of winners').setRequired(true).setMinValue(1),
      )
      .addStringOption((opt) =>
        opt.setName('time').setDescription('Duration e.g. 30m, 2h, 1d').setRequired(true),
      )
      .addStringOption((opt) =>
        opt.setName('prize').setDescription('Prize description').setRequired(true),
      )
      .addStringOption((opt) =>
        opt
          .setName('requirement')
          .setDescription('Entry requirement type')
          .addChoices(
            { name: 'None', value: 'none' },
            { name: 'Invites', value: 'invites' },
            { name: 'Role', value: 'roles' },
          ),
      )
      .addStringOption((opt) =>
        opt.setName('requirement_value').setDescription('Invite count or role ID'),
      )
      .addStringOption((opt) => opt.setName('image').setDescription('Embed image URL')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('end')
      .setDescription('End a giveaway early')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Giveaway message ID').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('reroll')
      .setDescription('Reroll winners for an ended giveaway')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Giveaway message ID').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('list-entries')
      .setDescription('List giveaway entries')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Giveaway message ID').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('get-data')
      .setDescription('View giveaway details')
      .addStringOption((opt) =>
        opt.setName('message_id').setDescription('Giveaway message ID').setRequired(true),
      ),
  )
  .addSubcommand((sub) => sub.setName('get-all').setDescription('List active giveaways in this server'));

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  create: handlers.executeCreate,
  end: handlers.executeEnd,
  reroll: handlers.executeReroll,
  'list-entries': handlers.executeListEntries,
  'get-data': handlers.executeGetData,
  'get-all': handlers.executeGetAll,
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
    buildSimpleReply(`${icons.info} Use \`/giveaway ${sub}\` for giveaway actions.`, false),
  );
}
