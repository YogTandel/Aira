import { getRedis, isRedisEnabled } from '@/lib/redis';

/** Short L1 TTL — cuts Redis round-trips on hot keys (prefix, music settings). */
const L1_TTL_MS = 5_000;

const l1 = new Map<string, { raw: string; expires: number }>();
const memoryFallback = new Map<string, { raw: string; expires: number | null }>();

function readL1(key: string) {
  const hit = l1.get(key);
  if (!hit) return null;
  if (hit.expires <= Date.now()) {
    l1.delete(key);
    return null;
  }
  return hit.raw;
}

function writeL1(key: string, raw: string) {
  l1.set(key, { raw, expires: Date.now() + L1_TTL_MS });
}

function readMemory(key: string) {
  const hit = memoryFallback.get(key);
  if (!hit) return null;
  if (hit.expires !== null && hit.expires <= Date.now()) {
    memoryFallback.delete(key);
    return null;
  }
  return hit.raw;
}

function writeMemory(key: string, raw: string, ttlSeconds?: number) {
  memoryFallback.set(key, {
    raw,
    expires: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
  });
}

export async function cacheGet(key: string): Promise<string | null> {
  const local = readL1(key) ?? readMemory(key);
  if (local !== null) return local;

  const redis = getRedis();
  if (!redis) return null;

  try {
    const value = await redis.get(key);
    if (value === null) return null;
    writeL1(key, value);
    return value;
  } catch {
    return readMemory(key);
  }
}

export async function cacheGetJson<T>(key: string): Promise<T | null> {
  const raw = await cacheGet(key);
  if (raw === null) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: string, ttlSeconds?: number) {
  writeL1(key, value);
  writeMemory(key, value, ttlSeconds);

  const redis = getRedis();
  if (!redis) return;

  try {
    if (ttlSeconds) {
      await redis.set(key, value, 'EX', ttlSeconds);
    } else {
      await redis.set(key, value);
    }
  } catch {
    // memory fallback already written
  }
}

export async function cacheSetJson(key: string, value: unknown, ttlSeconds?: number) {
  await cacheSet(key, JSON.stringify(value), ttlSeconds);
}

export async function cacheDel(key: string) {
  l1.delete(key);
  memoryFallback.delete(key);

  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.del(key);
  } catch {
    // ignore
  }
}

export async function cacheDelMany(keys: string[]) {
  if (!keys.length) return;
  for (const key of keys) {
    l1.delete(key);
    memoryFallback.delete(key);
  }

  const redis = getRedis();
  if (!redis) return;

  try {
    await redis.del(...keys);
  } catch {
    // ignore
  }
}

export function cacheStatus() {
  return {
    redisConfigured: isRedisEnabled(),
    redisConnected: Boolean(getRedis()),
    l1Size: l1.size,
    memoryFallbackSize: memoryFallback.size,
  };
}
