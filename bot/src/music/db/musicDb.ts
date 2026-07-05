import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { musicSettings } from '@/db/schema';
import { cacheDel, cacheGetJson, cacheSetJson } from '@/lib/cache';
import {
  DEFAULT_MUSIC_CARD_MODE,
  DEFAULT_MUSIC_THEME,
  isValidMusicCardMode,
  isValidMusicTheme,
  type MusicCardMode,
  type MusicTheme,
} from '@/music/themes';

export type MusicPanelMode = 'standard' | 'fleet';

export type MusicCardSettings = {
  theme: MusicTheme;
  mode: MusicCardMode;
  panelChannelId: string | null;
  panelMessageId: string | null;
  panelMode: MusicPanelMode;
  stay247: boolean;
};

export type MusicPanelConfig = {
  channelId: string;
  messageId: string;
};

const MUSIC_SETTINGS_TTL = 120;

function musicSettingsCacheKey(guildId: string) {
  return `aira:music:settings:${guildId}`;
}

export async function invalidateMusicSettingsCache(guildId: string) {
  await cacheDel(musicSettingsCacheKey(guildId));
}

function parsePanelMode(value: unknown): MusicPanelMode {
  return value === 'fleet' ? 'fleet' : 'standard';
}

function parseSettingsRow(row: typeof musicSettings.$inferSelect | undefined): MusicCardSettings {
  const theme =
    row?.theme && isValidMusicTheme(row.theme) ? row.theme : DEFAULT_MUSIC_THEME;
  const mode =
    row?.mode && isValidMusicCardMode(row.mode) ? row.mode : DEFAULT_MUSIC_CARD_MODE;

  return {
    theme,
    mode,
    panelChannelId: row?.panelChannelId ?? null,
    panelMessageId: row?.panelMessageId ?? null,
    panelMode: parsePanelMode(row?.panelMode),
    stay247: Boolean(row?.stay247),
  };
}

export async function getMusicSettings(guildId: string): Promise<MusicCardSettings> {
  const cacheKey = musicSettingsCacheKey(guildId);
  const cached = await cacheGetJson<MusicCardSettings>(cacheKey);
  if (cached) return cached;

  const [row] = await db.select().from(musicSettings).where(eq(musicSettings.guildId, guildId));
  const settings = parseSettingsRow(row);
  await cacheSetJson(cacheKey, settings, MUSIC_SETTINGS_TTL);
  return settings;
}

export async function isStay247Enabled(guildId: string) {
  const settings = await getMusicSettings(guildId);
  return settings.stay247;
}

export async function setStay247(guildId: string, enabled: boolean) {
  await setMusicSettings(guildId, { stay247: enabled });
}

export async function getMusicPanel(guildId: string): Promise<MusicPanelConfig | null> {
  const settings = await getMusicSettings(guildId);
  if (!settings.panelChannelId || !settings.panelMessageId) return null;
  return { channelId: settings.panelChannelId, messageId: settings.panelMessageId };
}

export function isFleetMusicPanel(settings: MusicCardSettings) {
  return settings.panelMode === 'fleet';
}

export function hasMusicPanel(settings: MusicCardSettings) {
  return Boolean(settings.panelChannelId && settings.panelMessageId);
}

export function isMusicPanelChannel(settings: MusicCardSettings, channelId: string) {
  return Boolean(settings.panelChannelId && settings.panelChannelId === channelId);
}

export async function getMusicTheme(guildId: string): Promise<MusicTheme> {
  const settings = await getMusicSettings(guildId);
  return settings.theme;
}

export async function setMusicSettings(
  guildId: string,
  updates: Partial<MusicCardSettings>,
) {
  const current = await getMusicSettings(guildId);
  const theme = updates.theme ?? current.theme;
  const mode = updates.mode ?? current.mode;
  const panelChannelId =
    updates.panelChannelId !== undefined ? updates.panelChannelId : current.panelChannelId;
  const panelMessageId =
    updates.panelMessageId !== undefined ? updates.panelMessageId : current.panelMessageId;
  const panelMode = updates.panelMode ?? current.panelMode;
  const stay247 = updates.stay247 !== undefined ? (updates.stay247 ? 1 : 0) : (current.stay247 ? 1 : 0);
  const now = new Date().toISOString();

  await db
    .insert(musicSettings)
    .values({
      guildId,
      theme,
      mode,
      panelChannelId,
      panelMessageId,
      panelMode,
      stay247,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: musicSettings.guildId,
      set: { theme, mode, panelChannelId, panelMessageId, panelMode, stay247, updatedAt: now },
    });

  await invalidateMusicSettingsCache(guildId);
}

export async function setMusicPanel(
  guildId: string,
  channelId: string,
  messageId: string,
  panelMode?: MusicPanelMode,
) {
  await setMusicSettings(guildId, {
    panelChannelId: channelId,
    panelMessageId: messageId,
    ...(panelMode ? { panelMode } : {}),
  });
}

export async function setMusicTheme(guildId: string, theme: MusicTheme) {
  await setMusicSettings(guildId, { theme });
}

export async function setMusicCardMode(guildId: string, mode: MusicCardMode) {
  await setMusicSettings(guildId, { mode });
}
