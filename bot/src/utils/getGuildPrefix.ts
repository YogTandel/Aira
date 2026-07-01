import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { env } from '@/config/env';
import { guildPrefixes } from '@/db/schema';
import { cacheDel, cacheGet, cacheSet } from '@/lib/cache';

const PREFIX_CACHE_TTL = 600;

function prefixCacheKey(guildId: string) {
  return `aira:prefix:${guildId}`;
}

export async function invalidateGuildPrefixCache(guildId: string) {
  await cacheDel(prefixCacheKey(guildId));
}

/**
 * Get the custom prefix for a guild, or fall back to `env.PREFIX`.
 * Cached in Redis + L1 memory (10 min TTL).
 */
export async function getGuildPrefix(guildId: string): Promise<string> {
  const cacheKey = prefixCacheKey(guildId);
  const cached = await cacheGet(cacheKey);
  if (cached) return cached;

  try {
    const [row] = await db.select().from(guildPrefixes).where(eq(guildPrefixes.guildId, guildId));
    const prefix = row?.prefix ?? env.PREFIX;
    await cacheSet(cacheKey, prefix, PREFIX_CACHE_TTL);
    return prefix;
  } catch {
    return env.PREFIX;
  }
}
