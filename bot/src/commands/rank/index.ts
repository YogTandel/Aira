import { ChannelType, InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/rank/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['level', 'lvl', 'ranks'];

export const data = new SlashCommandBuilder()
  .setName('rank')
  .setDescription('View and manage server leveling')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show rank commands'))
  .addSubcommand((sub) =>
    sub
      .setName('show')
      .setDescription('View a member\'s rank')
      .addUserOption((opt) => opt.setName('user').setDescription('Member to view')),
  )
  .addSubcommand((sub) => sub.setName('leaderboard').setDescription('Top levels in this server'))
  .addSubcommand((sub) =>
    sub
      .setName('config')
      .setDescription('Enable or disable XP gain (Administrator)')
      .addBooleanOption((opt) =>
        opt.setName('enabled').setDescription('Enable XP gain').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('announce')
      .setDescription('Enable/disable level-up announcements (Administrator)')
      .addBooleanOption((opt) =>
        opt.setName('enabled').setDescription('Enable announcements').setRequired(true),
      )
      .addChannelOption((opt) =>
        opt
          .setName('channel')
          .setDescription('Channel to announce in (defaults to the message channel)')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('message')
      .setDescription('Set or reset the level-up message (Administrator)')
      .addStringOption((opt) =>
        opt
          .setName('action')
          .setDescription('Action')
          .setRequired(true)
          .addChoices({ name: 'Set', value: 'set' }, { name: 'Reset', value: 'reset' }),
      )
      .addStringOption((opt) =>
        opt
          .setName('text')
          .setDescription('Message template ({user}, {mention}, {level}, {server})')
          .setMaxLength(300),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('ignore-channels')
      .setDescription('Manage channels that do not grant XP (Administrator)')
      .addStringOption((opt) =>
        opt
          .setName('action')
          .setDescription('Action')
          .setRequired(true)
          .addChoices(
            { name: 'Add', value: 'add' },
            { name: 'Remove', value: 'remove' },
            { name: 'List', value: 'list' },
          ),
      )
      .addChannelOption((opt) => opt.setName('channel').setDescription('Channel')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('set-cooldown')
      .setDescription('Set the XP cooldown in milliseconds (Administrator)')
      .addIntegerOption((opt) =>
        opt.setName('ms').setDescription('Cooldown in milliseconds').setRequired(true).setMinValue(0),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('ureset')
      .setDescription('Reset a member\'s rank data (Administrator)')
      .addUserOption((opt) => opt.setName('member').setDescription('Member').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('reset-guild')
      .setDescription('Reset all rank data in this server (Administrator)')
      .addBooleanOption((opt) =>
        opt.setName('confirm').setDescription('Confirm the reset').setRequired(true),
      ),
  )
  .addSubcommandGroup((group) =>
    group
      .setName('roles')
      .setDescription('Manage level-up role rewards (Manage Server)')
      .addSubcommand((sub) =>
        sub
          .setName('add')
          .setDescription('Assign a role reward to a level')
          .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(true))
          .addIntegerOption((opt) =>
            opt.setName('level').setDescription('Level required').setRequired(true).setMinValue(1),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName('remove')
          .setDescription('Remove a role reward')
          .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(true)),
      )
      .addSubcommand((sub) => sub.setName('list').setDescription('List configured role rewards')),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  show: handlers.executeShow,
  leaderboard: handlers.executeLeaderboard,
  config: handlers.executeConfig,
  announce: handlers.executeAnnounce,
  message: handlers.executeMessage,
  'ignore-channels': handlers.executeIgnoreChannels,
  'set-cooldown': handlers.executeSetCooldown,
  ureset: handlers.executeUreset,
  'reset-guild': handlers.executeResetGuild,
};

const ROLE_GROUP_HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  add: handlers.executeRoleAdd,
  remove: handlers.executeRoleRemove,
  list: handlers.executeRoleList,
};

export async function execute(interaction: any) {
  const group = interaction.options.getSubcommandGroup(false);
  const sub = interaction.options.getSubcommand();

  if (group === 'roles') {
    const handler = ROLE_GROUP_HANDLERS[sub];
    if (handler) return handler(interaction);
    return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
  }

  const handler = HANDLERS[sub];
  if (handler) return handler(interaction);
  return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'show';

  switch (sub) {
    case 'help':
      return handlers.executePrefixHelp(message);
    case 'show':
      return handlers.executePrefixShow(message);
    case 'leaderboard':
    case 'lb':
      return handlers.executePrefixLeaderboard(message);
    default:
      return message.reply(
        buildSimpleReply(`${icons.info} Use \`/rank ${sub}\` for rank actions.`, false),
      );
  }
}
