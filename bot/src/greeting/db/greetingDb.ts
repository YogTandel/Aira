import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { greetingSettings } from '@/db/schema';
import { cacheDel, cacheGetJson, cacheSetJson } from '@/lib/cache';
import type {
  GreetingGuildSettings,
  GreetingKind,
  GreetingMessageConfig,
  GreetingMessageType,
} from '@/greeting/types';

const TTL = 120;

function cacheKey(guildId: string) {
  return `aira:greeting:settings:${guildId}`;
}

function defaultMessageConfig(): GreetingMessageConfig {
  return {
    enabled: false,
    channelId: null,
    type: 'embed',
    content: null,
    autoDelete: 0,
    title: null,
    description: null,
    color: null,
    thumbnail: null,
    image: null,
    footer: null,
  };
}

function parseRow(
  row: typeof greetingSettings.$inferSelect | undefined,
  guildId: string,
): GreetingGuildSettings {
  const welcome = defaultMessageConfig();
  const farewell = defaultMessageConfig();

  if (row) {
    welcome.enabled = Boolean(row.welcomeEnabled);
    welcome.channelId = row.welcomeChannelId ?? null;
    welcome.type = (row.welcomeType as GreetingMessageType) || 'simple';
    welcome.content = row.welcomeContent ?? null;
    welcome.autoDelete = row.welcomeAutoDelete ?? 0;
    welcome.title = row.welcomeTitle ?? null;
    welcome.description = row.welcomeDescription ?? null;
    welcome.color = row.welcomeColor ?? null;
    welcome.thumbnail = row.welcomeThumbnail ?? null;
    welcome.image = row.welcomeImage ?? null;
    welcome.footer = row.welcomeFooter ?? null;

    farewell.enabled = Boolean(row.farewellEnabled);
    farewell.channelId = row.farewellChannelId ?? null;
    farewell.type = (row.farewellType as GreetingMessageType) || 'simple';
    farewell.content = row.farewellContent ?? null;
    farewell.autoDelete = row.farewellAutoDelete ?? 0;
    farewell.title = row.farewellTitle ?? null;
    farewell.description = row.farewellDescription ?? null;
    farewell.color = row.farewellColor ?? null;
    farewell.thumbnail = row.farewellThumbnail ?? null;
    farewell.image = row.farewellImage ?? null;
    farewell.footer = row.farewellFooter ?? null;
  }

  return { guildId, welcome, farewell };
}

function rowFromSettings(settings: GreetingGuildSettings) {
  const { welcome: w, farewell: f } = settings;
  return {
    guildId: settings.guildId,
    welcomeEnabled: w.enabled,
    welcomeChannelId: w.channelId,
    welcomeType: w.type,
    welcomeContent: w.content,
    welcomeAutoDelete: w.autoDelete,
    welcomeTitle: w.title,
    welcomeDescription: w.description,
    welcomeColor: w.color,
    welcomeThumbnail: w.thumbnail,
    welcomeImage: w.image,
    welcomeFooter: w.footer,
    farewellEnabled: f.enabled,
    farewellChannelId: f.channelId,
    farewellType: f.type,
    farewellContent: f.content,
    farewellAutoDelete: f.autoDelete,
    farewellTitle: f.title,
    farewellDescription: f.description,
    farewellColor: f.color,
    farewellThumbnail: f.thumbnail,
    farewellImage: f.image,
    farewellFooter: f.footer,
    updatedAt: new Date().toISOString(),
  };
}

export async function invalidateGreetingSettingsCache(guildId: string) {
  await cacheDel(cacheKey(guildId));
}

export async function getGreetingSettings(guildId: string): Promise<GreetingGuildSettings> {
  const cached = await cacheGetJson<GreetingGuildSettings>(cacheKey(guildId));
  if (cached) return cached;

  const [row] = await db
    .select()
    .from(greetingSettings)
    .where(eq(greetingSettings.guildId, guildId));
  const settings = parseRow(row, guildId);
  await cacheSetJson(cacheKey(guildId), settings, TTL);
  return settings;
}

export async function setGreetingSettings(
  guildId: string,
  updates: {
    welcome?: Partial<GreetingMessageConfig>;
    farewell?: Partial<GreetingMessageConfig>;
  },
) {
  const current = await getGreetingSettings(guildId);
  const merged: GreetingGuildSettings = {
    guildId,
    welcome: { ...current.welcome, ...updates.welcome },
    farewell: { ...current.farewell, ...updates.farewell },
  };

  await db
    .insert(greetingSettings)
    .values(rowFromSettings(merged))
    .onConflictDoUpdate({
      target: greetingSettings.guildId,
      set: rowFromSettings(merged),
    });

  await invalidateGreetingSettingsCache(guildId);
  return merged;
}

export function getKindConfig(
  settings: GreetingGuildSettings,
  kind: GreetingKind,
): GreetingMessageConfig {
  return kind === 'welcome' ? settings.welcome : settings.farewell;
}

export async function resetGreetingKind(guildId: string, kind: GreetingKind) {
  const fresh = defaultMessageConfig();
  if (kind === 'welcome') {
    return setGreetingSettings(guildId, { welcome: fresh });
  }
  return setGreetingSettings(guildId, { farewell: fresh });
}
