import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { musicSettings } from '@/db/schema';
import {
  DEFAULT_MUSIC_CARD_MODE,
  DEFAULT_MUSIC_THEME,
  isValidMusicCardMode,
  isValidMusicTheme,
  type MusicCardMode,
  type MusicTheme,
} from '@/music/themes';

export type MusicCardSettings = {
  theme: MusicTheme;
  mode: MusicCardMode;
};

export async function getMusicSettings(guildId: string): Promise<MusicCardSettings> {
  const [row] = await db.select().from(musicSettings).where(eq(musicSettings.guildId, guildId));

  const theme =
    row?.theme && isValidMusicTheme(row.theme) ? row.theme : DEFAULT_MUSIC_THEME;
  const mode =
    row?.mode && isValidMusicCardMode(row.mode) ? row.mode : DEFAULT_MUSIC_CARD_MODE;

  return { theme, mode };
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
  const now = new Date().toISOString();

  await db
    .insert(musicSettings)
    .values({ guildId, theme, mode, updatedAt: now })
    .onConflictDoUpdate({
      target: musicSettings.guildId,
      set: { theme, mode, updatedAt: now },
    });
}

export async function setMusicTheme(guildId: string, theme: MusicTheme) {
  await setMusicSettings(guildId, { theme });
}

export async function setMusicCardMode(guildId: string, mode: MusicCardMode) {
  await setMusicSettings(guildId, { mode });
}
