import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { getSlotPositionMs } from '@/music/playerPosition';

const PROGRESS_BUCKET_MS = 4_000;

type FleetUiSnapshot = {
  trackKey: string;
  paused: boolean;
  workerId: string;
  loop: string;
  lastImageAt: number;
  positionBucket: number;
};

const panelUiByScope = new Map<string, FleetUiSnapshot>();
const vcUiByPlayer = new WeakMap<object, FleetUiSnapshot>();

function scopeKey(guildId: string, workerId?: WorkerId) {
  return workerId !== undefined ? `${guildId}:${workerId}` : guildId;
}

function buildTrackKey(slot: FleetSlot | undefined) {
  if (!slot?.trackTitle || (slot.status !== 'playing' && slot.status !== 'paused')) {
    return `idle:${slot?.workerId ?? '?'}`;
  }
  return `${slot.workerId}|${slot.trackTitle}|${slot.trackAuthor ?? ''}|${slot.status}`;
}

export function resetFleetPanelUi(guildId: string) {
  for (const key of panelUiByScope.keys()) {
    if (key === guildId || key.startsWith(`${guildId}:`)) {
      panelUiByScope.delete(key);
    }
  }
}

export function resetFleetSlotPanelUi(guildId: string, workerId: WorkerId) {
  panelUiByScope.delete(scopeKey(guildId, workerId));
}

export function resetFleetVcUi(player: object) {
  vcUiByPlayer.delete(player);
}

function getSnapshot(scope: { guildId: string; workerId?: WorkerId } | { player: object }) {
  if ('player' in scope) return vcUiByPlayer.get(scope.player);
  return panelUiByScope.get(scopeKey(scope.guildId, scope.workerId));
}

function positionBucket(slot: FleetSlot | undefined) {
  return Math.floor(Math.max(0, getSlotPositionMs(slot ?? {})) / PROGRESS_BUCKET_MS);
}

export function shouldRefreshFleetImage(
  scope: { guildId: string; workerId?: WorkerId } | { player: object },
  slot: FleetSlot | undefined,
  force = false,
) {
  if (force) return true;

  const trackKey = buildTrackKey(slot);
  const snapshot = getSnapshot(scope);
  const bucket = positionBucket(slot);

  if (!snapshot || snapshot.trackKey !== trackKey) return true;
  // Keep the PNG static between meaningful events. Re-rendering progress every
  // few seconds creates native image/Discord-upload bursts that can contend
  // with Lavalink and cause audible stutter on a shared host.
  void bucket;
  return false;
}

export function shouldRefreshFleetControls(
  scope: { guildId: string; workerId?: WorkerId } | { player: object },
  slot: FleetSlot | undefined,
) {
  const paused = Boolean(slot?.paused);
  const workerId = slot?.workerId ?? '?';
  const loop = slot?.loop ?? 'none';
  const snapshot = getSnapshot(scope);

  if (!snapshot) return true;
  return snapshot.paused !== paused || snapshot.workerId !== workerId || snapshot.loop !== loop;
}

export function markFleetUiRefreshed(
  scope: { guildId: string; workerId?: WorkerId } | { player: object },
  slot: FleetSlot | undefined,
  options?: { image?: boolean; controls?: boolean },
) {
  const trackKey = buildTrackKey(slot);
  const paused = Boolean(slot?.paused);
  const workerId = slot?.workerId ?? '?';
  const loop = slot?.loop ?? 'none';
  const now = Date.now();

  const prev = getSnapshot(scope);

  const next: FleetUiSnapshot = {
    trackKey,
    paused,
    workerId,
    loop,
    positionBucket:
      options?.image === false && prev ? prev.positionBucket : positionBucket(slot),
    lastImageAt:
      options?.image === false && prev
        ? prev.lastImageAt
        : options?.image === true || !prev
          ? now
          : prev.lastImageAt,
  };

  if ('player' in scope) {
    vcUiByPlayer.set(scope.player, next);
  } else {
    panelUiByScope.set(scopeKey(scope.guildId, scope.workerId), next);
  }
}

export function didFleetTrackChange(
  scope: { guildId: string; workerId?: WorkerId } | { player: object },
  slot: FleetSlot | undefined,
) {
  const trackKey = buildTrackKey(slot);
  const snapshot = getSnapshot(scope);
  return !snapshot || snapshot.trackKey !== trackKey;
}

/** Per-player track change (fleet workers 1–2). */
export function didFleetSlotTrackChange(guildId: string, workerId: WorkerId, slot: FleetSlot) {
  return didFleetTrackChange({ guildId, workerId }, slot);
}

export function shouldRefreshFleetSlotImage(
  guildId: string,
  workerId: WorkerId,
  slot: FleetSlot | undefined,
  force = false,
) {
  return shouldRefreshFleetImage({ guildId, workerId }, slot, force);
}

export function markFleetSlotUi(
  guildId: string,
  workerId: WorkerId,
  slot: FleetSlot | undefined,
  options?: { image?: boolean; controls?: boolean },
) {
  markFleetUiRefreshed({ guildId, workerId }, slot, options);
}
