import { cacheGetJson, cacheSet } from '@/lib/cache';
import { getRedis } from '@/lib/redis';
import { fleetStateKey, FLEET_STATE_TTL_SEC } from '@/music/fleet/protocol';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import { FLEET_PLAYER_IDS } from '@/music/fleet/types';
import { playerBotId } from '@/music/fleet/guildWorkers';

export function createEmptyFleetState(): FleetState {
  return {
    slots: FLEET_PLAYER_IDS.map((workerId) => ({
      workerId,
      botUserId: playerBotId(workerId),
      status: 'idle',
      voiceChannelId: null,
      voiceChannelName: null,
      trackTitle: null,
      trackAuthor: null,
      trackAlbum: null,
      trackArtUrl: null,
      positionMs: 0,
      durationMs: 0,
      memberCount: 0,
      paused: false,
      loop: 'none',
      volume: 100,
      updatedAt: Date.now(),
    })),
  };
}

function normalizeFleetState(state: FleetState): FleetState {
  const base = createEmptyFleetState();
  const byId = new Map<WorkerId, FleetSlot>();

  for (const slot of base.slots) {
    byId.set(slot.workerId, slot);
  }

  for (const slot of state.slots ?? []) {
    const existing = byId.get(slot.workerId);
    if (existing) {
      byId.set(slot.workerId, {
        ...existing,
        ...slot,
        trackArtUrl: slot.trackArtUrl ?? existing.trackArtUrl ?? null,
      });
    }
  }

  return { slots: FLEET_PLAYER_IDS.map((id) => byId.get(id)!).filter(Boolean) };
}

export async function getFleetState(guildId: string): Promise<FleetState> {
  const redis = getRedis();
  if (redis) {
    const raw = await redis.get(fleetStateKey(guildId)).catch(() => null);
    if (raw) {
      try {
        return normalizeFleetState(JSON.parse(raw) as FleetState);
      } catch {
        // fall through
      }
    }
  }

  const cached = await cacheGetJson<FleetState>(fleetStateKey(guildId));
  if (cached) return normalizeFleetState(cached);

  const empty = createEmptyFleetState();
  await setFleetState(guildId, empty);
  return empty;
}

export async function setFleetState(guildId: string, state: FleetState) {
  const payload = JSON.stringify(state);
  const redis = getRedis();
  if (redis) {
    await redis.set(fleetStateKey(guildId), payload, 'EX', FLEET_STATE_TTL_SEC).catch(() => null);
  }
  await cacheSet(fleetStateKey(guildId), JSON.stringify(state), FLEET_STATE_TTL_SEC);
}

export async function updateFleetSlot(guildId: string, slot: FleetSlot) {
  const state = await getFleetState(guildId);
  const index = state.slots.findIndex((s) => s.workerId === slot.workerId);
  if (index >= 0) {
    state.slots[index] = { ...slot, updatedAt: Date.now() };
  } else {
    state.slots.push({ ...slot, updatedAt: Date.now() });
  }
  await setFleetState(guildId, state);
  return state;
}

export function getFleetSlot(state: FleetState, workerId: WorkerId) {
  return state.slots.find((s) => s.workerId === workerId) ?? null;
}

export async function clearFleetState(guildId: string) {
  const redis = getRedis();
  if (redis) {
    await redis.del(fleetStateKey(guildId)).catch(() => null);
  }
}

export function isSlotStale(slot: FleetSlot, maxAgeMs = 60_000) {
  if (slot.status === 'idle') return false;
  return Date.now() - slot.updatedAt > maxAgeMs;
}

export async function markStaleSlotsIdle(guildId: string) {
  const state = await getFleetState(guildId);
  let changed = false;

  for (const slot of state.slots) {
    if (isSlotStale(slot)) {
      Object.assign(slot, {
        status: 'idle',
        voiceChannelId: null,
        voiceChannelName: null,
        trackTitle: null,
        trackAuthor: null,
        trackAlbum: null,
        trackArtUrl: null,
        positionMs: 0,
        durationMs: 0,
        memberCount: 0,
        paused: false,
        updatedAt: Date.now(),
      });
      changed = true;
    }
  }

  if (changed) await setFleetState(guildId, state);
  return changed;
}
