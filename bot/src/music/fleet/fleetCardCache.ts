import type { FleetSlot, WorkerId } from '@/music/fleet/types';

type CachedCard = {
  trackKey: string;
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

export function getCachedFleetCardBuffer(
  guildId: string,
  workerId: WorkerId,
  slot: FleetSlot | undefined,
): Buffer | null {
  const entry = cache.get(cacheKey(guildId, workerId));
  if (!entry) return null;
  if (entry.trackKey !== buildTrackKey(slot)) return null;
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
