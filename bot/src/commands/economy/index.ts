import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as handlers from '@/commands/economy/commands/handlers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = ['eco'];

export const data = new SlashCommandBuilder()
  .setName('economy')
  .setDescription('Earn, spend, and manage server currency')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show economy commands'))
  .addSubcommand((sub) =>
    sub
      .setName('balance')
      .setDescription('Check wallet and bank balance')
      .addUserOption((opt) => opt.setName('user').setDescription('Member to check')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('deposit')
      .setDescription('Move coins from wallet to bank')
      .addStringOption((opt) =>
        opt.setName('amount').setDescription('Amount or "all"').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('withdraw')
      .setDescription('Move coins from bank to wallet')
      .addStringOption((opt) =>
        opt.setName('amount').setDescription('Amount or "all"').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('pay')
      .setDescription('Send coins to another member')
      .addUserOption((opt) => opt.setName('member').setDescription('Recipient').setRequired(true))
      .addIntegerOption((opt) =>
        opt.setName('amount').setDescription('Amount to send').setRequired(true).setMinValue(1),
      ),
  )
  .addSubcommand((sub) => sub.setName('daily').setDescription('Claim your daily reward'))
  .addSubcommand((sub) => sub.setName('weekly').setDescription('Claim your weekly reward'))
  .addSubcommand((sub) => sub.setName('monthly').setDescription('Claim your monthly reward'))
  .addSubcommand((sub) => sub.setName('work').setDescription('Work for a random payout'))
  .addSubcommand((sub) =>
    sub
      .setName('rob')
      .setDescription('Attempt to steal coins from another member')
      .addUserOption((opt) => opt.setName('member').setDescription('Target').setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName('shop').setDescription('Browse and buy roles with coins'))
  .addSubcommand((sub) => sub.setName('leaderboard').setDescription('Top balances in this server'))
  .addSubcommand((sub) =>
    sub
      .setName('balance-add')
      .setDescription('Add coins to a member\'s wallet (Administrator)')
      .addUserOption((opt) => opt.setName('member').setDescription('Member').setRequired(true))
      .addIntegerOption((opt) =>
        opt.setName('amount').setDescription('Amount to add').setRequired(true).setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('balance-remove')
      .setDescription('Remove coins from a member\'s wallet (Administrator)')
      .addUserOption((opt) => opt.setName('member').setDescription('Member').setRequired(true))
      .addIntegerOption((opt) =>
        opt.setName('amount').setDescription('Amount to remove').setRequired(true).setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('config')
      .setDescription('Enable or disable the economy system (Administrator)')
      .addBooleanOption((opt) =>
        opt.setName('enabled').setDescription('Enable economy commands').setRequired(true),
      ),
  )
  .addSubcommandGroup((group) =>
    group
      .setName('role')
      .setDescription('Manage the role shop (Manage Server)')
      .addSubcommand((sub) =>
        sub
          .setName('add')
          .setDescription('Add a role to the shop')
          .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(true))
          .addIntegerOption((opt) =>
            opt.setName('price').setDescription('Price in coins').setRequired(true).setMinValue(1),
          )
          .addIntegerOption((opt) =>
            opt
              .setName('boost')
              .setDescription('Reward multiplier (1-5)')
              .setMinValue(1)
              .setMaxValue(5),
          ),
      )
      .addSubcommand((sub) =>
        sub
          .setName('remove')
          .setDescription('Remove a role from the shop')
          .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(true)),
      )
      .addSubcommand((sub) => sub.setName('list').setDescription('List roles in the shop')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('set-money')
      .setDescription('Set a reward amount (Administrator)')
      .addStringOption((opt) =>
        opt
          .setName('type')
          .setDescription('Reward type')
          .setRequired(true)
          .addChoices(
            { name: 'Daily', value: 'daily' },
            { name: 'Weekly', value: 'weekly' },
            { name: 'Monthly', value: 'monthly' },
          ),
      )
      .addIntegerOption((opt) =>
        opt.setName('amount').setDescription('New amount').setRequired(true).setMinValue(0),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('set-cooldown')
      .setDescription('Set a cooldown in milliseconds (Administrator)')
      .addStringOption((opt) =>
        opt
          .setName('type')
          .setDescription('Cooldown type')
          .setRequired(true)
          .addChoices({ name: 'Rob', value: 'rob' }, { name: 'Work', value: 'work' }),
      )
      .addIntegerOption((opt) =>
        opt.setName('ms').setDescription('Cooldown in milliseconds').setRequired(true).setMinValue(0),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('reset-user')
      .setDescription('Reset a member\'s economy data (Administrator)')
      .addUserOption((opt) => opt.setName('member').setDescription('Member').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('reset-guild')
      .setDescription('Reset all economy data in this server (Administrator)')
      .addBooleanOption((opt) =>
        opt.setName('confirm').setDescription('Confirm the reset').setRequired(true),
      ),
  );

const HANDLERS: Record<string, (i: any) => Promise<unknown>> = {
  help: handlers.executeHelp,
  balance: handlers.executeBalance,
  deposit: handlers.executeDeposit,
  withdraw: handlers.executeWithdraw,
  pay: handlers.executePay,
  daily: handlers.executeDaily,
  weekly: handlers.executeWeekly,
  monthly: handlers.executeMonthly,
  work: handlers.executeWork,
  rob: handlers.executeRob,
  shop: handlers.executeShop,
  leaderboard: handlers.executeLeaderboard,
  'balance-add': handlers.executeBalanceAdd,
  'balance-remove': handlers.executeBalanceRemove,
  config: handlers.executeConfig,
  'set-money': handlers.executeSetMoney,
  'set-cooldown': handlers.executeSetCooldown,
  'reset-user': handlers.executeResetUser,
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

  if (group === 'role') {
    const handler = ROLE_GROUP_HANDLERS[sub];
    if (handler) return handler(interaction);
    return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
  }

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
    case 'balance':
    case 'bal':
      return handlers.executePrefixBalance(message, rest);
    case 'daily':
      return handlers.executePrefixDaily(message);
    case 'weekly':
      return handlers.executePrefixWeekly(message);
    case 'monthly':
      return handlers.executePrefixMonthly(message);
    case 'work':
      return handlers.executePrefixWork(message);
    case 'leaderboard':
    case 'lb':
      return handlers.executePrefixLeaderboard(message);
    default:
      return message.reply(
        buildSimpleReply(`${icons.info} Use \`/economy ${sub}\` for economy actions.`, false),
      );
  }
}
