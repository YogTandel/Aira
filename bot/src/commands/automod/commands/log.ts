import { ChannelType, MessageFlags } from 'discord.js';
import { logger } from '@/utils/logger';
import { buildAutomodLogsSetUI } from '@/commands/automod/ui/log/SetUI';
import { buildAutomodLogsMainUI } from '@/commands/automod/ui/log/MainUI';
import { buildAutomodLogsNotSetUI } from '@/commands/automod/ui/log/NotSetUI';
import { buildAutomodLogsRemovedUI } from '@/commands/automod/ui/log/RemovedUI';
import { buildAutomodLogsAlreadySetUI } from '@/commands/automod/ui/log/AlreadySetUI';
import { buildAutomodLogsInvalidUsageUI } from '@/commands/automod/ui/log/InvalidUsageUI';
import {
  getAutomodRules,
  getAutomodLogChannel,
  setAutomodLogChannelInDB,
} from '@/commands/automod/db/automodDb';

/**
 * Convert a fetched Discord.js AutoModerationAction to the format expected
 * by guild.autoModerationRules.edit() — camelCase differs between read/write.
 *
 * Read  (Discord.js object): { channelId, durationSeconds, customMessage }
 * Write (edit options):       { channel,  durationSeconds, customMessage }
 */
function toEditAction(action: any): any {
  const result: any = { type: action.type };
  const m = action.metadata;
  if (!m) return result;

  if (action.type === 1 && m.customMessage) {
    result.metadata = { customMessage: m.customMessage };
  } else if (action.type === 3 && m.durationSeconds) {
    result.metadata = { durationSeconds: m.durationSeconds };
  }
  // type 2 (send_alert) is always stripped here — we re-add it below if needed

  return result;
}

/**
 * Sync log channel to all Discord AutoMod rules in parallel.
 * Adds SEND_ALERT_MESSAGE (type 2) if channelId given, removes it if null.
 */
async function syncLogChannelToDiscord(guild: any, channelId: string | null) {
  const rules = await getAutomodRules(guild.id);

  await Promise.all(
    rules
      .filter((rule) => rule.discordRuleId)
      .map(async (rule) => {
        try {
          const discordRule = await guild.autoModerationRules.fetch(rule.discordRuleId);

          // Rebuild actions — strip old send_alert, keep everything else
          const editActions = discordRule.actions
            .filter((a: any) => a.type !== 2)
            .map(toEditAction);

          if (channelId) {
            editActions.push({ type: 2, metadata: { channel: channelId } });
          }

          await guild.autoModerationRules.edit(rule.discordRuleId, { actions: editActions });
        } catch (err) {
          logger.warn(`[Automod] Failed to sync log channel for rule ${rule.discordRuleId}`, err);
        }
      }),
  );
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  // Defer immediately — syncLogChannelToDiscord makes multiple Discord API
  // calls which would otherwise exceed the 3-second response window.
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const guild = interaction.guild;
  const guildId = guild.id;
  const sub = interaction.options.getSubcommand();
  const channel = interaction.options.getChannel?.('channel');

  const current = await getAutomodLogChannel(guildId);

  if (sub === 'set') {
    if (!channel || channel.type !== ChannelType.GuildText) {
      return interaction.editReply({
        components: [buildAutomodLogsInvalidUsageUI(interaction.client, interaction.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (current === channel.id) {
      return interaction.editReply({
        components: [buildAutomodLogsAlreadySetUI(interaction.client, guild, channel.id)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await setAutomodLogChannelInDB(guildId, channel.id);
    await syncLogChannelToDiscord(guild, channel.id);

    return interaction.editReply({
      components: [buildAutomodLogsSetUI(interaction.client, guild, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (sub === 'remove') {
    if (!current) {
      return interaction.editReply({
        components: [buildAutomodLogsNotSetUI(interaction.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await setAutomodLogChannelInDB(guildId, null);
    await syncLogChannelToDiscord(guild, null);

    return interaction.editReply({
      components: [buildAutomodLogsRemovedUI(interaction.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return interaction.editReply({
    components: [buildAutomodLogsMainUI(interaction.client, guild, current ?? undefined)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 * No interaction timeout — no defer needed.
 */
export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const guildId = guild.id;
  const sub = args.shift()?.toLowerCase();

  const current = await getAutomodLogChannel(guildId);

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

    await setAutomodLogChannelInDB(guildId, channel.id);
    await syncLogChannelToDiscord(guild, channel.id);

    return message.reply({
      components: [buildAutomodLogsSetUI(message.client, guild, channel.id)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (sub === 'remove') {
    if (!current) {
      return message.reply({
        components: [buildAutomodLogsNotSetUI(message.client, guild)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await setAutomodLogChannelInDB(guildId, null);
    await syncLogChannelToDiscord(guild, null);

    return message.reply({
      components: [buildAutomodLogsRemovedUI(message.client, guild)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return message.reply({
    components: [buildAutomodLogsMainUI(message.client, guild, current ?? undefined)],
    flags: MessageFlags.IsComponentsV2,
  });
}
