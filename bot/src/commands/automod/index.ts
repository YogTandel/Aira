import { SlashCommandBuilder, MessageFlags } from 'discord.js';
import { logger } from '@/utils/logger';
import { buildSimpleReply } from '@/ui/SimpleUI';

import * as logs from '@/commands/automod/commands/log';
import * as help from '@/commands/automod/commands/help';
import * as whitelist from '@/commands/automod/commands/wl';
import * as config from '@/commands/automod/commands/config';
import * as enable from '@/commands/automod/commands/enable';
import * as disable from '@/commands/automod/commands/disable';
import * as punishment from '@/commands/automod/commands/punishment';
import * as add from '@/commands/automod/commands/add';
import * as remove from '@/commands/automod/commands/remove';
import * as reset from '@/commands/automod/commands/reset';

import { checkAccessAndReply } from '@/commands/customize/utils/checkAccessAndReply';

/**
 * SLASH STRUCTURE
 */
export const data = new SlashCommandBuilder()
  .setName('automod')
  .setDescription('Manage Discord Auto Moderation')

  /**
   * HELP
   */
  .addSubcommand((sub) => sub.setName('help').setDescription('Show automod help menu'))

  /**
   * ENABLE / DISABLE
   */
  .addSubcommand((sub) => sub.setName('enable').setDescription('Enable automod system'))
  .addSubcommand((sub) => sub.setName('disable').setDescription('Disable automod system'))

  /**
   * CONFIG
   */
  .addSubcommand((sub) => sub.setName('config').setDescription('Configure automod rules'))

  /**
   * PUNISHMENT
   */
  .addSubcommand((sub) => sub.setName('punishment').setDescription('Set automod punishment type'))

  /**
   * ADD/REMOVE RULES
   */
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add a specific automod rule')
      .addStringOption((opt) =>
        opt
          .setName('rule_type')
          .setDescription('Rule type to add')
          .setRequired(true)
          .addChoices(
            { name: 'Anti Spam', value: 'spam' },
            { name: 'Mention Spam', value: 'mention_spam' },
            { name: 'Bad Words Filter', value: 'keyword_preset' },
            { name: 'Anti Links', value: 'keyword' },
          ),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove a specific automod rule')
      .addStringOption((opt) =>
        opt
          .setName('rule_type')
          .setDescription('Rule type to remove')
          .setRequired(true)
          .addChoices(
            { name: 'Anti Spam', value: 'spam' },
            { name: 'Mention Spam', value: 'mention_spam' },
            { name: 'Bad Words Filter', value: 'keyword_preset' },
            { name: 'Anti Links', value: 'keyword' },
          ),
      ),
  )

  /**
   * RESET
   */
  .addSubcommand((sub) => sub.setName('reset').setDescription('Remove all automod rules'))

  /**
   * LOG
   */
  .addSubcommandGroup((group) =>
    group
      .setName('logs')
      .setDescription('Manage automod logs')
      .addSubcommand((sub) =>
        sub
          .setName('set')
          .setDescription('Set logs channel')
          .addChannelOption((opt) =>
            opt.setName('channel').setDescription('Channel').setRequired(true),
          ),
      )
      .addSubcommand((sub) => sub.setName('remove').setDescription('Remove logs channel')),
  )

  /**
   * WHITELIST GROUP
   */
  .addSubcommandGroup((group) =>
    group
      .setName('wl')
      .setDescription('Manage automod whitelist')

      .addSubcommand((sub) =>
        sub
          .setName('user_add')
          .setDescription('Add user to whitelist')
          .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
      )

      .addSubcommand((sub) =>
        sub
          .setName('user_remove')
          .setDescription('Remove user from whitelist')
          .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
      )

      .addSubcommand((sub) =>
        sub
          .setName('role_add')
          .setDescription('Add role to whitelist')
          .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(true)),
      )

      .addSubcommand((sub) =>
        sub
          .setName('role_remove')
          .setDescription('Remove role from whitelist')
          .addRoleOption((opt) => opt.setName('role').setDescription('Role').setRequired(true)),
      )

      .addSubcommand((sub) => sub.setName('list').setDescription('List whitelist')),
  );

/**
 * SLASH EXECUTE
 */
export async function execute(interaction: any) {
  try {
    const sub = interaction.options.getSubcommand();
    const group = interaction.options.getSubcommandGroup(false);

    /**
     * HELP (public)
     */
    if (sub === 'help') {
      return help.execute(interaction);
    }

    /**
     * PERMISSION CHECK
     */
    if (!(await checkAccessAndReply(interaction))) return;

    /**
     * ROOT COMMANDS
     */
    if (!group) {
      if (sub === 'enable') return enable.execute(interaction);
      if (sub === 'disable') return disable.execute(interaction);
      if (sub === 'config') return config.execute(interaction);
      if (sub === 'punishment') return punishment.execute(interaction);
      if (sub === 'add') return add.execute(interaction);
      if (sub === 'remove') return remove.execute(interaction);
      if (sub === 'reset') return reset.execute(interaction);
    }

    /**
     * WHITELIST GROUP
     */
    if (group === 'wl') {
      return whitelist.execute(interaction);
    }

    /**
     * LOGS
     */
    if (group === 'logs') {
      return logs.execute(interaction);
    }
  } catch (error) {
    logger.error('[Automod] Unhandled error in execute:', error);
    try {
      return interaction.reply(buildSimpleReply('❌ An unexpected error occurred', true));
    } catch (replyError) {
      logger.error('[Automod] Failed to send error reply:', replyError);
    }
  }
}

/**
 * PREFIX EXECUTE
 */
export async function executePrefix(message: any, args: string[]) {
  const sub = args.shift()?.toLowerCase();

  /**
   * HELP (public)
   */
  if (!sub || sub === 'help') {
    return help.executePrefix(message);
  }

  /**
   * PERMISSION CHECK
   */
  if (!(await checkAccessAndReply(message, true))) return;

  /**
   * ROOT COMMANDS
   */
  if (sub === 'enable') return enable.executePrefix(message);
  if (sub === 'disable') return disable.executePrefix(message);
  if (sub === 'config') return config.executePrefix(message);
  if (sub === 'punishment') return punishment.executePrefix(message);
  if (sub === 'add') return add.executePrefix(message, args);
  if (sub === 'remove') return remove.executePrefix(message, args);
  if (sub === 'reset') return reset.executePrefix(message, args);

  /**
   * WHITELIST
   */
  if (sub === 'wl') {
    return whitelist.executePrefix(message, args);
  }

  /**
   * LOGS
   */
  if (sub === 'logs') {
    return logs.executePrefix(message, args);
  }
}
