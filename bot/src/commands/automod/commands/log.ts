import { MessageFlags, ChannelType } from 'discord.js';

import { buildAutomodLogsSetUI } from '@/commands/automod/ui/log/SetUI';
import { buildAutomodLogsMainUI } from '@/commands/automod/ui/log/MainUI';
import { buildAutomodLogsNotSetUI } from '@/commands/automod/ui/log/NotSetUI';
import { buildAutomodLogsRemovedUI } from '@/commands/automod/ui/log/RemovedUI';
import { buildAutomodLogsAlreadySetUI } from '@/commands/automod/ui/log/AlreadySetUI';
import { buildAutomodLogsInvalidUsageUI } from '@/commands/automod/ui/log/InvalidUsageUI';

/**
 * TEMP STORE (replace with DB later)
 */
const logsStore: Map<string, string | null> = new Map();

/**
 * GET LOG CHANNEL
 */
function getLogs(guildId: string) {
  return logsStore.get(guildId) || null;
}

/**
 * SET LOG CHANNEL
 */
function setLogs(guildId: string, channelId: string | null) {
  logsStore.set(guildId, channelId);
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  const guildId = guild.id;

  const sub = interaction.options.getSubcommand();
  const channel = interaction.options.getChannel('channel');

  const current = getLogs(guildId);

  /**
   * SET
   */
  if (sub === 'set') {
    if (!channel || channel.type !== ChannelType.GuildText) {
      return interaction.reply({
        components: [buildAutomodLogsInvalidUsageUI(interaction.client, interaction.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (current === channel.id) {
      return interaction.reply({
        components: [buildAutomodLogsAlreadySetUI(interaction.client, guild, channel.id)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    setLogs(guildId, channel.id);

    return interaction.reply({
      components: [buildAutomodLogsSetUI(interaction.client, guild, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * REMOVE
   */
  if (sub === 'remove') {
    if (!current) {
      return interaction.reply({
        components: [buildAutomodLogsNotSetUI(interaction.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    setLogs(guildId, null);

    return interaction.reply({
      components: [buildAutomodLogsRemovedUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DEFAULT (SHOW UI)
   */
  return interaction.reply({
    components: [buildAutomodLogsMainUI(interaction.client, guild, current)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const guildId = guild.id;

  const sub = args.shift()?.toLowerCase();

  const current = getLogs(guildId);

  /**
   * SET
   */
  if (sub === 'set') {
    const channel = message.mentions.channels.first() || guild.channels.cache.get(args[0]);

    if (!channel || channel.type !== ChannelType.GuildText) {
      return message.reply({
        components: [buildAutomodLogsInvalidUsageUI(message.client, message.author)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (current === channel.id) {
      return message.reply({
        components: [buildAutomodLogsAlreadySetUI(message.client, guild, channel.id)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    setLogs(guildId, channel.id);

    return message.reply({
      components: [buildAutomodLogsSetUI(message.client, guild, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * REMOVE
   */
  if (sub === 'remove') {
    if (!current) {
      return message.reply({
        components: [buildAutomodLogsNotSetUI(message.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    setLogs(guildId, null);

    return message.reply({
      components: [buildAutomodLogsRemovedUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * DEFAULT
   */
  return message.reply({
    components: [buildAutomodLogsMainUI(message.client, guild, current)],
    flags: MessageFlags.IsComponentsV2,
  });
}
