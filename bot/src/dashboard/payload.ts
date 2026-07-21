import type { Client, Guild } from 'discord.js';
import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { antinuke, guildPrefixes, reactionRoles, roleSelectPanels } from '@/db/schema';
import { getAutomodLogChannel, getAutomodRules } from '@/commands/automod/db/automodDb';
import { getLoggerSettings } from '@/logger/db/loggerDb';
import { LOGGER_CHANNEL_META } from '@/logger/types';
import { getGreetingSettings } from '@/greeting/db/greetingDb';
import { env } from '@/config/env';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { getAutoroleIds } from '@/autorole/db';
import { getLeaderboard, totalInvites } from '@/invites/db';
import { getGuildGiveaways } from '@/giveaway/db';
import { getSuggestionSettings } from '@/suggestions/db';
import { getGuildCounters } from '@/counter/db';

function mapDashboardChannels(guild: Guild) {
  const text = guild.channels.cache
    .filter((c) => c.isTextBased() && !c.isDMBased())
    .map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      parentId: 'parentId' in c ? (c.parentId ?? null) : null,
    }));

  const categories = guild.channels.cache
    .filter((c) => c.type === 4)
    .map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type,
      parentId: null as string | null,
    }));

  return [...categories, ...text].sort((a, b) => a.name.localeCompare(b.name));
}

export async function buildGuildDashboardPayload(client: Client, guildId: string) {
  const guild = client.guilds.cache.get(guildId) ?? (await client.guilds.fetch(guildId).catch(() => null));
  if (!guild) {
    throw Object.assign(new Error('Bot is not in this server'), { status: 404 });
  }

  const [prefixRow] = await db
    .select()
    .from(guildPrefixes)
    .where(eq(guildPrefixes.guildId, guildId))
    .limit(1);

  const [antinukeRow] = await db.select().from(antinuke).where(eq(antinuke.guildId, guildId)).limit(1);
  const automodRules = await getAutomodRules(guildId);
  const automodLogChannel = await getAutomodLogChannel(guildId);
  const logger = await getLoggerSettings(guildId);
  const greeting = await getGreetingSettings(guildId);
  const prefix = await getGuildPrefix(guildId);

  const autoroleIds = await getAutoroleIds(guildId);
  const inviteLeaderboard = await getLeaderboard(guildId, 15);
  const guildGiveaways = await getGuildGiveaways(guildId);
  const suggestionSettingsRow = await getSuggestionSettings(guildId);
  const counters = await getGuildCounters(guildId);

  const guildReactionRoles = await db
    .select()
    .from(reactionRoles)
    .where(eq(reactionRoles.guildId, guildId));
  const guildRoleSelectPanels = await db
    .select()
    .from(roleSelectPanels)
    .where(eq(roleSelectPanels.guildId, guildId));

  const reactionPanelsByMessage = new Map<
    string,
    { messageId: string; type: string; roles: { roleId: string; emojiKey: string; emojiName: string | null }[] }
  >();
  for (const row of guildReactionRoles) {
    const existing = reactionPanelsByMessage.get(row.messageId);
    if (existing) {
      existing.roles.push({ roleId: row.roleId, emojiKey: row.emojiKey, emojiName: row.emojiName });
    } else {
      reactionPanelsByMessage.set(row.messageId, {
        messageId: row.messageId,
        type: row.type,
        roles: [{ roleId: row.roleId, emojiKey: row.emojiKey, emojiName: row.emojiName }],
      });
    }
  }

  const selectPanelsByMessage = new Map<
    string,
    {
      messageId: string;
      placeholder: string | null;
      options: { roleId: string; label: string; description: string | null; emoji: string | null }[];
    }
  >();
  for (const row of guildRoleSelectPanels) {
    const existing = selectPanelsByMessage.get(row.messageId);
    if (existing) {
      existing.options.push({
        roleId: row.roleId,
        label: row.label,
        description: row.description,
        emoji: row.emoji,
      });
      if (row.placeholder) existing.placeholder = row.placeholder;
    } else {
      selectPanelsByMessage.set(row.messageId, {
        messageId: row.messageId,
        placeholder: row.placeholder ?? null,
        options: [
          { roleId: row.roleId, label: row.label, description: row.description, emoji: row.emoji },
        ],
      });
    }
  }

  return {
    guild: {
      id: guild.id,
      name: guild.name,
      iconUrl: guild.iconURL({ size: 128 }),
      memberCount: guild.memberCount,
    },
    settings: {
      prefix,
      defaultPrefix: env.PREFIX,
      prefixConfigured: Boolean(prefixRow),
      antinuke: {
        enabled: Boolean(antinukeRow?.enabled),
        logChannelId: antinukeRow?.logChannelId ?? null,
      },
      automod: {
        ruleCount: automodRules.length,
        enabledRules: automodRules.filter((r) => r.enabled).length,
        logChannelId: automodLogChannel,
      },
      logger: {
        enabled: logger.enabled,
        categoryId: logger.categoryId,
        channels: Object.fromEntries(
          LOGGER_CHANNEL_META.map((meta) => [meta.key, logger[meta.key]]),
        ),
      },
      greeting: {
        welcome: greeting.welcome,
        farewell: greeting.farewell,
      },
    },
    channels: mapDashboardChannels(guild),
    autorole: {
      roleIds: autoroleIds,
    },
    invites: {
      topInviters: inviteLeaderboard.map((row) => ({
        userId: row.userId,
        regular: row.regular,
        bonus: row.bonus,
        leaves: row.leaves,
        total: totalInvites(row),
      })),
      guildTotal: inviteLeaderboard.reduce((sum, row) => sum + totalInvites(row), 0),
    },
    giveaways: {
      active: guildGiveaways
        .filter((g) => !g.ended)
        .map((g) => ({
          messageId: g.messageId,
          channelId: g.channelId,
          prize: g.prize,
          hostedBy: g.hostedBy,
          winnerCount: g.winnerCount,
          entryCount: g.entries.length,
          expiresAt: g.expiresAt,
          requirementType: g.requirementType,
          requirementValue: g.requirementValue,
        })),
      ended: guildGiveaways
        .filter((g) => g.ended)
        .map((g) => ({
          messageId: g.messageId,
          channelId: g.channelId,
          prize: g.prize,
          winnerCount: g.winnerCount,
          winners: g.winners ?? [],
        })),
    },
    suggestions: {
      channelId: suggestionSettingsRow?.channelId ?? null,
      enabled: suggestionSettingsRow?.enabled ?? false,
    },
    counters: counters.map((c) => ({
      id: c.id,
      channelId: c.channelId,
      template: c.template,
      counterType: c.counterType,
    })),
    roles: {
      reactionPanels: Array.from(reactionPanelsByMessage.values()),
      selectPanels: Array.from(selectPanelsByMessage.values()),
    },
    meta: {
      loggerLabels: LOGGER_CHANNEL_META.map((m) => ({
        key: m.key,
        label: m.label,
        channelName: m.channelName,
      })),
    },
  };
}
