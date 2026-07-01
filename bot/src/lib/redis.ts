import Redis from 'ioredis';

import { env } from '@/config/env';
import { logger } from '@/utils/logger';

let client: Redis | null = null;
let connectPromise: Promise<Redis | null> | null = null;

export function isRedisEnabled() {
  return Boolean(env.REDIS_URL);
}

export function getRedis() {
  return client;
}

export async function connectRedis() {
  if (!env.REDIS_URL) {
    logger.warn('[Redis] REDIS_URL not set — using in-memory cache only');
    return null;
  }

  if (client) return client;

  if (!connectPromise) {
    connectPromise = (async () => {
      try {
        const redis = new Redis(env.REDIS_URL!, {
          maxRetriesPerRequest: 2,
          lazyConnect: true,
          enableReadyCheck: true,
        });

        redis.on('error', (err) => {
          logger.error('[Redis] connection error:', err.message);
        });

        await redis.connect();
        client = redis;
        logger.success('[Redis] Connected');
        return redis;
      } catch (err) {
        logger.error('[Redis] Failed to connect — falling back to in-memory cache', err);
        connectPromise = null;
        return null;
      }
    })();
  }

  return connectPromise;
}

export async function disconnectRedis() {
  if (!client) return;

  try {
    await client.quit();
    logger.info('[Redis] Disconnected');
  } catch {
    client.disconnect();
  } finally {
    client = null;
    connectPromise = null;
  }
}
