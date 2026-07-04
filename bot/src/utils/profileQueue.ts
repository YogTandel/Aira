import sharp from 'sharp';
import { Client } from 'discord.js';
import { logger } from '@/utils/logger';
import { refreshPanelForProfile } from '@/music/panel';

interface Job {
  client: Client;
  guildId: string;
  name?: string | null;
  avatarUrl?: string | null;
  bannerUrl?: string | null;
}

type ImageKind = 'gif' | 'png' | 'webp' | 'jpeg';

const queue: Job[] = [];
let running = false;

const lastApplied = new Map<string, Job>();
const retryCount = new Map<string, number>();

const AVATAR_MAX_BYTES = 256_000;
const BANNER_MAX_BYTES = 512_000;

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
    await delay(1500);
  }

  running = false;
}

async function fetchImage(url: string) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });

  if (!res.ok) throw new Error(`Fetch failed: ${url}`);

  const contentType = res.headers.get('content-type');
  const buffer = Buffer.from(new Uint8Array(await res.arrayBuffer()));
  const kind = detectImageKind(url, contentType, buffer);

  return { buffer, kind };
}

function detectImageKind(url: string, contentType: string | null, buffer: Buffer): ImageKind {
  const mime = contentType?.split(';')[0]?.trim().toLowerCase();
  const lowerUrl = url.toLowerCase();

  if (mime === 'image/gif' || lowerUrl.includes('.gif')) return 'gif';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';

  if (buffer.length >= 3 && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
    return 'gif';
  }
  if (buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50) return 'png';
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46
  ) {
    return 'webp';
  }

  return 'jpeg';
}

function toDataUri(buffer: Buffer, kind: ImageKind) {
  const mime =
    kind === 'gif'
      ? 'image/gif'
      : kind === 'png'
        ? 'image/png'
        : kind === 'webp'
          ? 'image/webp'
          : 'image/jpeg';

  return `data:${mime};base64,${buffer.toString('base64')}`;
}

async function compressAnimatedGif(
  buffer: Buffer,
  maxBytes: number,
  target: { width: number; height: number },
): Promise<Buffer | null> {
  const attempts = [
    { width: target.width, height: target.height, colours: 256 },
    { width: Math.round(target.width * 0.75), height: Math.round(target.height * 0.75), colours: 128 },
    { width: Math.round(target.width * 0.5), height: Math.round(target.height * 0.5), colours: 64 },
    { width: 480, height: 180, colours: 32 },
    { width: 320, height: 120, colours: 16 },
  ];

  for (const attempt of attempts) {
    try {
      const output = Buffer.from(
        await sharp(buffer, { animated: true })
          .resize(attempt.width, attempt.height, { fit: 'cover' })
          .gif({ colours: attempt.colours, effort: 8 })
          .toBuffer(),
      );

      if (output.length <= maxBytes) {
        logger.info(
          `GIF compressed ${buffer.length} → ${output.length} bytes (${attempt.width}x${attempt.height})`,
        );
        return output;
      }

      logger.warn(
        `GIF still ${output.length} bytes at ${attempt.width}x${attempt.height}, trying smaller…`,
      );
    } catch (err) {
      logger.warn('GIF compression attempt failed:', err);
    }
  }

  return null;
}

async function prepareImageDataUri(
  url: string,
  maxBytes: number,
  resize: { width: number; height: number } | null,
) {
  const { buffer, kind } = await fetchImage(url);

  if (buffer.length <= maxBytes) {
    return toDataUri(buffer, kind);
  }

  if (kind === 'gif') {
    const target = resize ?? { width: 680, height: 240 };
    const compressed = await compressAnimatedGif(buffer, maxBytes, target);

    if (compressed) {
      return toDataUri(compressed, 'gif');
    }

    logger.warn(
      `GIF is ${buffer.length} bytes and could not be compressed under ${maxBytes}. ` +
        'Discord banner/avatar limit is 512 KB / 256 KB — use a shorter or smaller GIF.',
    );
    return null;
  }

  let output: Buffer = buffer;

  if (resize) {
    output = Buffer.from(
      await sharp(output)
        .resize(resize.width, resize.height, { fit: 'cover' })
        .jpeg({ quality: 80 })
        .toBuffer(),
    );
    logger.warn('Image compressed (80%)');
  }

  if (output.length > maxBytes) {
    output = Buffer.from(await sharp(output).jpeg({ quality: 60 }).toBuffer());
    logger.warn('Image compressed (60%)');
  }

  if (output.length > maxBytes) {
    logger.warn(`Image still too large after compression (${output.length} bytes)`);
    return null;
  }

  return toDataUri(output, 'jpeg');
}

async function executeJob(job: Job) {
  try {
    const prev = lastApplied.get(job.guildId);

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

    if (job.avatarUrl !== undefined) {
      if (job.avatarUrl === null) {
        body.avatar = null;
      } else {
        body.avatar = await prepareImageDataUri(job.avatarUrl, AVATAR_MAX_BYTES, {
          width: 512,
          height: 512,
        });
      }
    }

    if (job.bannerUrl !== undefined) {
      if (job.bannerUrl === null) {
        body.banner = null;
      } else {
        body.banner = await prepareImageDataUri(job.bannerUrl, BANNER_MAX_BYTES, {
          width: 680,
          height: 240,
        });
      }
    }

    if (Object.keys(body).length === 0) return;

    await job.client.rest.patch(`/guilds/${job.guildId}/members/@me`, {
      body,
    });

    lastApplied.set(job.guildId, job);
    retryCount.delete(job.guildId);

    logger.info('✅ Profile applied');

    if (job.avatarUrl !== undefined || job.name !== undefined) {
      await refreshPanelForProfile(job.client, job.guildId).catch(() => null);
    }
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
