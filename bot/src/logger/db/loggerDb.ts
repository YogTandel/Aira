import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { loggerSettings } from '@/db/schema';
import { cacheDel, cacheGetJson, cacheSetJson } from '@/lib/cache';
import type { LoggerChannelKey, LoggerEventType, LoggerGuildSettings } from '@/logger/types';
import { LOGGER_CHANNEL_META } from '@/logger/types';

const TTL = 120;

function cacheKey(guildId: string) {
  return `aira:logger:settings:${guildId}`;
}

function parseRow(
  row: typeof loggerSettings.$inferSelect | undefined,
  guildId: string,
): LoggerGuildSettings {
  return {
    guildId,
    enabled: Boolean(row?.enabled),
    categoryId: row?.categoryId ?? null,
    moderationChannelId: row?.moderationChannelId ?? null,
    messageDeleteChannelId: row?.messageDeleteChannelId ?? null,
    messageEditChannelId: row?.messageEditChannelId ?? null,
    voiceChannelId: row?.voiceChannelId ?? null,
    memberChannelId: row?.memberChannelId ?? null,
    joinChannelId: row?.joinChannelId ?? null,
    leaveChannelId: row?.leaveChannelId ?? null,
    serverChannelId: row?.serverChannelId ?? null,
  };
}

export async function invalidateLoggerSettingsCache(guildId: string) {
  await cacheDel(cacheKey(guildId));
}

export async function getLoggerSettings(guildId: string): Promise<LoggerGuildSettings> {
  const cached = await cacheGetJson<LoggerGuildSettings>(cacheKey(guildId));
  if (cached) return cached;

  const [row] = await db.select().from(loggerSettings).where(eq(loggerSettings.guildId, guildId));
  const settings = parseRow(row, guildId);
  await cacheSetJson(cacheKey(guildId), settings, TTL);
  return settings;
}

export async function setLoggerSettings(
  guildId: string,
  updates: Partial<LoggerGuildSettings>,
) {
  const current = await getLoggerSettings(guildId);
  const merged = { ...current, ...updates, guildId };
  const now = new Date().toISOString();

  await db
    .insert(loggerSettings)
    .values({
      guildId,
      enabled: merged.enabled,
      categoryId: merged.categoryId,
      moderationChannelId: merged.moderationChannelId,
      messageDeleteChannelId: merged.messageDeleteChannelId,
      messageEditChannelId: merged.messageEditChannelId,
      voiceChannelId: merged.voiceChannelId,
      memberChannelId: merged.memberChannelId,
      joinChannelId: merged.joinChannelId,
      leaveChannelId: merged.leaveChannelId,
      serverChannelId: merged.serverChannelId,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: loggerSettings.guildId,
      set: {
        enabled: merged.enabled,
        categoryId: merged.categoryId,
        moderationChannelId: merged.moderationChannelId,
        messageDeleteChannelId: merged.messageDeleteChannelId,
        messageEditChannelId: merged.messageEditChannelId,
        voiceChannelId: merged.voiceChannelId,
        memberChannelId: merged.memberChannelId,
        joinChannelId: merged.joinChannelId,
        leaveChannelId: merged.leaveChannelId,
        serverChannelId: merged.serverChannelId,
        updatedAt: now,
      },
    });

  await invalidateLoggerSettingsCache(guildId);
}

export function channelIdForEvent(
  settings: LoggerGuildSettings,
  event: LoggerEventType,
): string | null {
  const meta = LOGGER_CHANNEL_META.find((m) => m.event === event);
  if (!meta) return null;
  return settings[meta.key];
}

export function clearLoggerChannel(settings: LoggerGuildSettings, key: LoggerChannelKey) {
  return { ...settings, [key]: null };
}
