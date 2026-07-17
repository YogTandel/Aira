import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { getSlotPositionMs } from '@/music/playerPosition';

const PROGRESS_BUCKET_MS = 12_000;
const PROGRESS_IMAGE_MS = 12_000;

type CachedCard = {
  trackKey: string;
  positionBucket: number;
  lastImageAt: number;
  buffer: Buffer;
};

const cache = new Map<string, CachedCard>();

function cacheKey(guildId: string, workerId: WorkerId) {
  return `${guildId}:${workerId}`;
}

function buildTrackKey(slot: FleetSlot | undefined) {
  if (!slot?.trackTitle || (slot.status !== 'playing' && slot.status !== 'paused')) {
    return `idle:${slot?.workerId ?? '?'}`;
  }
  return `${slot.workerId}|${slot.trackTitle}|${slot.trackAuthor ?? ''}|${slot.status}`;
}

function positionBucket(slot: FleetSlot | undefined) {
  return Math.floor(Math.max(0, getSlotPositionMs(slot ?? {})) / PROGRESS_BUCKET_MS);
}

export function getCachedFleetCardBuffer(
  guildId: string,
  workerId: WorkerId,
  slot: FleetSlot | undefined,
): Buffer | null {
  const entry = cache.get(cacheKey(guildId, workerId));
  if (!entry) return null;

  const trackKey = buildTrackKey(slot);
  const bucket = positionBucket(slot);

  if (entry.trackKey !== trackKey) return null;
  if (entry.positionBucket !== bucket) return null;
  if (Date.now() - entry.lastImageAt >= PROGRESS_IMAGE_MS) return null;

  return entry.buffer;
}

export function setCachedFleetCardBuffer(
  guildId: string,
  workerId: WorkerId,
  slot: FleetSlot | undefined,
  buffer: Buffer,
) {
  cache.set(cacheKey(guildId, workerId), {
    trackKey: buildTrackKey(slot),
    positionBucket: positionBucket(slot),
    lastImageAt: Date.now(),
    buffer,
  });
}

export function clearFleetCardCache(guildId: string, workerId?: WorkerId) {
  if (workerId !== undefined) {
    cache.delete(cacheKey(guildId, workerId));
    return;
  }

  for (const key of cache.keys()) {
    if (key.startsWith(`${guildId}:`)) {
      cache.delete(key);
    }
  }
}
