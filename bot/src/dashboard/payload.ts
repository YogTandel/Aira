import type { Client, Guild } from 'discord.js';
import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { antinuke, guildPrefixes } from '@/db/schema';
import { getAutomodLogChannel, getAutomodRules } from '@/commands/automod/db/automodDb';
import { getLoggerSettings } from '@/logger/db/loggerDb';
import { LOGGER_CHANNEL_META } from '@/logger/types';
import { getGreetingSettings } from '@/greeting/db/greetingDb';
import { env } from '@/config/env';
import { getGuildPrefix } from '@/utils/getGuildPrefix';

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
    meta: {
      loggerLabels: LOGGER_CHANNEL_META.map((m) => ({
        key: m.key,
        label: m.label,
        channelName: m.channelName,
      })),
    },
  };
}
