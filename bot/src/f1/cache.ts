import { cacheGetJson, cacheSetJson } from '@/lib/cache';

const PREFIX = 'aira:f1:';

export const F1_CACHE_TTL = {
  schedule: 60 * 60,
  standings: 15 * 60,
  results: 30 * 60,
  quali: 30 * 60,
  sprint: 30 * 60,
  drivers: 60 * 60,
} as const;

export async function f1CacheGet<T>(key: string): Promise<T | null> {
  return cacheGetJson<T>(`${PREFIX}${key}`);
}

export async function f1CacheSet(key: string, value: unknown, ttlSeconds: number) {
  await cacheSetJson(`${PREFIX}${key}`, value, ttlSeconds);
}
