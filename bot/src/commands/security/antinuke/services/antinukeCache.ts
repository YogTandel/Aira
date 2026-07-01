import { cacheGetJson, cacheSetJson } from '@/lib/cache';

const WINDOW_MS = 10_000;
const CACHE_TTL = 15;

function actionKey(guildId: string, userId: string, key: string) {
  return `aira:antinuke:${guildId}:${userId}:${key}`;
}

export async function trackAction(guildId: string, userId: string, key: string) {
  const id = actionKey(guildId, userId, key);
  const now = Date.now();

  const data = (await cacheGetJson<{ count: number; timestamp: number }>(id)) ?? {
    count: 0,
    timestamp: now,
  };

  if (now - data.timestamp > WINDOW_MS) {
    data.count = 0;
    data.timestamp = now;
  }

  data.count++;
  await cacheSetJson(id, data, CACHE_TTL);

  return data.count;
}
