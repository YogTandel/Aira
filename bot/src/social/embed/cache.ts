import { getEmbedSettings } from '@/social/embed/db';

type CachedSettings = Awaited<ReturnType<typeof getEmbedSettings>>;

const settingsCache = new Map<string, { value: CachedSettings; expiresAt: number }>();
const CACHE_TTL_MS = 60_000;

export function invalidateEmbedSettingsCache(guildId?: string) {
  if (guildId) {
    settingsCache.delete(guildId);
    return;
  }
  settingsCache.clear();
}

export async function getEmbedSettingsCached(guildId: string): Promise<CachedSettings> {
  const cached = settingsCache.get(guildId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const value = await getEmbedSettings(guildId);
  settingsCache.set(guildId, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}
