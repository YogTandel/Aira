import { Client } from 'discord.js';
import { logger } from '@/utils/logger';
import sharp from 'sharp';

interface Job {
  client: Client;
  guildId: string;
  name?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
}

const queue: Job[] = [];
let running = false;

// 🔥 prevent duplicate updates
const lastApplied = new Map<string, Job>();

// 🔥 prevent infinite retry loops
const retryCount = new Map<string, number>();

export function enqueueProfileUpdate(job: Job) {
  queue.push(job);
  processQueue();
}

async function processQueue() {
  if (running) return;
  running = true;

  while (queue.length > 0) {
    const job = queue.shift()!;
    await executeJob(job);
    await delay(1500); // rate limit safe
  }

  running = false;
}

/**
 * 🔥 SAFE FETCH → BUFFER (FIXES TS ERROR)
 */
async function fetchBuffer(url: string): Promise<Buffer> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });

  if (!res.ok) throw new Error(`Fetch failed: ${url}`);

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(new Uint8Array(arrayBuffer)); // ✅ FIX
}

/**
 * 🔥 MAIN EXECUTION
 */
async function executeJob(job: Job) {
  try {
    const prev = lastApplied.get(job.guildId);

    // 🔥 skip unchanged
    if (
      prev &&
      prev.name === job.name &&
      prev.avatarUrl === job.avatarUrl &&
      prev.bannerUrl === job.bannerUrl
    ) {
      logger.info('⏩ Skipped (no changes)');
      return;
    }

    const body: {
      nick?: string | null;
      avatar?: string | null;
      banner?: string | null;
    } = {};

    if (job.name !== undefined) body.nick = job.name;

    /**
     * 🔥 AVATAR
     */
    if (job.avatarUrl !== undefined) {
      if (job.avatarUrl === null) {
        body.avatar = null;
      } else {
        let buffer = await fetchBuffer(job.avatarUrl);

        // compress
        if (buffer.length > 256_000) {
          buffer = await sharp(buffer)
            .resize(512, 512, { fit: 'cover' })
            .jpeg({ quality: 80 })
            .toBuffer();

          logger.warn('Avatar compressed (80%)');
        }

        if (buffer.length > 256_000) {
          buffer = await sharp(buffer).jpeg({ quality: 60 }).toBuffer();
          logger.warn('Avatar compressed (60%)');
        }

        if (buffer.length <= 256_000) {
          body.avatar = `data:image/jpeg;base64,${buffer.toString('base64')}`;
        } else {
          logger.warn('Avatar still too large after compression');
        }
      }
    }

    /**
     * 🔥 BANNER
     */
    if (job.bannerUrl !== undefined) {
      if (job.bannerUrl === null) {
        body.banner = null;
      } else {
        let buffer = await fetchBuffer(job.bannerUrl);

        if (buffer.length > 512_000) {
          buffer = await sharp(buffer)
            .resize(1024, 400, { fit: 'cover' })
            .jpeg({ quality: 75 })
            .toBuffer();

          logger.warn('Banner compressed');
        }

        if (buffer.length <= 512_000) {
          body.banner = `data:image/jpeg;base64,${buffer.toString('base64')}`;
        } else {
          logger.warn('Banner still too large after compression');
        }
      }
    }

    /**
     * 🔥 APPLY
     */
    await job.client.rest.patch(`/guilds/${job.guildId}/members/@me`, {
      body,
    });

    lastApplied.set(job.guildId, job);
    retryCount.delete(job.guildId);

    logger.info('✅ Profile applied');
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';

    logger.error(`Apply failed: ${message}`);

    const count = retryCount.get(job.guildId) ?? 0;

    if (count < 2) {
      retryCount.set(job.guildId, count + 1);

      logger.warn(`🔁 Retrying (${count + 1}/2)...`);

      await delay(3000);
      queue.unshift(job);
    } else {
      logger.error('❌ Max retries reached, skipping job');
      retryCount.delete(job.guildId);
    }
  }
}

function delay(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}
