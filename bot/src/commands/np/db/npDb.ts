import { eq } from 'drizzle-orm';

import { db } from '@/db';
import { noPrefixUsers } from '@/db/schema';
import { cacheGetJson, cacheSet, cacheSetJson } from '@/lib/cache';
import { getRedis } from '@/lib/redis';

export type NpUserType = 'timed' | 'lifetime' | 'privileged';

export type NpUserRow = {
  id: string;
  username: string;
  enabled: boolean;
  type: NpUserType;
  expiresAt: string | null;
};

const NP_CACHE_PREFIX = 'aira:np:user:';
const NPP_CACHE_PREFIX = 'aira:npp:user:';
const LAST_FETCH_KEY = 'aira:np:stats:lastFetch';
const CACHE_TTL = 300;

function npCacheKey(userId: string) {
  return `${NP_CACHE_PREFIX}${userId}`;
}

function nppCacheKey(userId: string) {
  return `${NPP_CACHE_PREFIX}${userId}`;
}

function isRowActive(row: NpUserRow, now = Date.now()) {
  if (!row.enabled) return false;
  if (row.type === 'timed' && row.expiresAt) {
    return new Date(row.expiresAt).getTime() > now;
  }
  return true;
}

async function countCacheKeys(pattern: string) {
  const redis = getRedis();
  if (!redis) return 0;

  let count = 0;
  let cursor = '0';

  do {
    const [next, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
    cursor = next;
    count += keys.length;
  } while (cursor !== '0');

  return count;
}

export async function cacheNoPrefixUser(row: NpUserRow) {
  const key = row.type === 'privileged' ? nppCacheKey(row.id) : npCacheKey(row.id);
  await cacheSetJson(key, row, CACHE_TTL);
}

export async function invalidateNoPrefixUserCache(userId: string) {
  const { cacheDel } = await import('@/lib/cache');
  await cacheDel(npCacheKey(userId));
  await cacheDel(nppCacheKey(userId));
}

export async function getNoPrefixAccess(userId: string): Promise<boolean> {
  const cached =
    (await cacheGetJson<NpUserRow>(npCacheKey(userId))) ??
    (await cacheGetJson<NpUserRow>(nppCacheKey(userId)));

  if (cached) return isRowActive(cached);

  const [row] = await db.select().from(noPrefixUsers).where(eq(noPrefixUsers.id, userId));
  if (!row) return false;

  const parsed: NpUserRow = {
    id: row.id,
    username: row.username,
    enabled: Boolean(row.enabled),
    type: (row.type as NpUserType) ?? 'lifetime',
    expiresAt: row.expiresAt ?? null,
  };

  if (isRowActive(parsed)) {
    await cacheNoPrefixUser(parsed);
  }

  await cacheSet(LAST_FETCH_KEY, String(Math.floor(Date.now() / 1000)), 3600);
  return isRowActive(parsed);
}

export type NpStats = {
  total: number;
  activeTimed: number;
  lifetime: number;
  expired: number;
  privileged: number;
  cachedNp: number;
  cachedNpp: number;
  lastFetch: number;
};

export async function getNpStats(): Promise<NpStats> {
  const rows = await db.select().from(noPrefixUsers);
  const now = Date.now();

  let activeTimed = 0;
  let lifetime = 0;
  let expired = 0;
  let privileged = 0;

  for (const row of rows) {
    const parsed: NpUserRow = {
      id: row.id,
      username: row.username,
      enabled: Boolean(row.enabled),
      type: (row.type as NpUserType) ?? 'lifetime',
      expiresAt: row.expiresAt ?? null,
    };

    const active = isRowActive(parsed, now);
    const timedExpired =
      parsed.type === 'timed' &&
      parsed.expiresAt &&
      new Date(parsed.expiresAt).getTime() <= now;

    if (parsed.type === 'privileged' && active) privileged++;
    else if (parsed.type === 'lifetime' && active) lifetime++;
    else if (parsed.type === 'timed') {
      if (active) activeTimed++;
      else if (timedExpired || !parsed.enabled) expired++;
    } else if (!parsed.enabled && parsed.type === 'lifetime') {
      // disabled lifetime rows stay in total only
    }

    if (active) await cacheNoPrefixUser(parsed);
  }

  const lastFetch = Math.floor(Date.now() / 1000);
  await cacheSet(LAST_FETCH_KEY, String(lastFetch), 3600);

  const storedLastFetch = await import('@/lib/cache').then((m) => m.cacheGet(LAST_FETCH_KEY));

  return {
    total: rows.length,
    activeTimed,
    lifetime,
    expired,
    privileged,
    cachedNp: await countCacheKeys(`${NP_CACHE_PREFIX}*`),
    cachedNpp: await countCacheKeys(`${NPP_CACHE_PREFIX}*`),
    lastFetch: storedLastFetch ? Number(storedLastFetch) : lastFetch,
  };
}
