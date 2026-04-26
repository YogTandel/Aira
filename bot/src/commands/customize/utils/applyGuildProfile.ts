import { logger } from '@/utils/logger';
import { ApplyGuildProfileOptions } from '@/types';

/**
 * CACHE (url → base64)
 */
const imageCache = new Map<string, string>();

async function urlToBase64(url: string) {
  if (imageCache.has(url)) {
    return imageCache.get(url)!;
  }

  const res = await fetch(url);
  if (!res.ok) throw new Error('Fetch failed');

  const buffer = Buffer.from(await res.arrayBuffer());
  const mime = res.headers.get('content-type') ?? 'image/png';

  const base64 = `data:${mime};base64,${buffer.toString('base64')}`;

  imageCache.set(url, base64);

  return base64;
}

/**
 * GLOBAL QUEUE
 */
const queue: (() => Promise<void>)[] = [];
let running = false;

async function runQueue() {
  if (running) return;
  running = true;

  while (queue.length > 0) {
    const job = queue.shift();
    if (!job) continue;

    try {
      await job();
    } catch (err) {
      logger.error('Queue job failed:', err);
    }

    // 🔥 SAFE DELAY (banner rate limit protection)
    await new Promise((r) => setTimeout(r, 2500));
  }

  running = false;
}

/**
 * LAST STATE (avoid duplicate updates)
 */
const lastProfiles = new Map<string, any>();

export async function applyGuildProfile({
  client,
  guildId,
  name,
  avatarUrl,
  bannerUrl,
}: ApplyGuildProfileOptions): Promise<void> {
  const prev = lastProfiles.get(guildId);

  // 🚫 SKIP IF NOTHING CHANGED
  if (prev && prev.name === name && prev.avatarUrl === avatarUrl && prev.bannerUrl === bannerUrl) {
    return;
  }

  lastProfiles.set(guildId, { name, avatarUrl, bannerUrl });

  queue.push(async () => {
    try {
      const body: any = {};

      /**
       * NAME
       */
      if (name !== undefined) {
        body.nick = name;
      }

      /**
       * AVATAR
       */
      if (avatarUrl !== undefined) {
        if (avatarUrl === null) {
          body.avatar = null;
        } else {
          body.avatar = await urlToBase64(avatarUrl);
        }
      }

      /**
       * BANNER
       */
      if (bannerUrl !== undefined) {
        if (bannerUrl === null) {
          body.banner = null;
        } else {
          body.banner = await urlToBase64(bannerUrl);
        }
      }

      if (Object.keys(body).length === 0) return;

      await client.rest.patch(`/guilds/${guildId}/members/@me`, { body });
    } catch (err: any) {
      /**
       * 🔥 RETRY ON RATE LIMIT
       */
      if (err?.status === 429) {
        logger.warn('Rate limited → retrying...');
        await new Promise((r) => setTimeout(r, 5000));

        queue.unshift(async () =>
          applyGuildProfile({ client, guildId, name, avatarUrl, bannerUrl }),
        );
      } else {
        logger.error(`Apply failed: ${err instanceof Error ? err.message : err}`);
      }
    }
  });

  runQueue();
}
