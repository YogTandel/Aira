/**
 * Soundy-style leave timers: empty-VC pause grace + destroy after queue end.
 * Queue-end leave is immediate when 24/7 is off (see QUEUE_END_LEAVE_MS).
 */

import { isStay247Enabled } from '@/music/db/musicDb';
import { isPlaylistFilling } from '@/music/playlistFillGuard';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { getPlayer } from '@/music/utils';

const EMPTY_VC_GRACE_MS = 30_000;
/** Natural queue end: leave immediately when 24/7 is disabled (no grace linger). */
const QUEUE_END_LEAVE_MS = 0;

const emptyVcTimeouts = new Map<string, NodeJS.Timeout>();
const emptyVcPaused = new Set<string>();
const queueEndTimeouts = new Map<string, NodeJS.Timeout>();

export function clearEmptyVcTimeout(guildId: string) {
  const t = emptyVcTimeouts.get(guildId);
  if (t) clearTimeout(t);
  emptyVcTimeouts.delete(guildId);
}

export function clearQueueEndLeaveTimeout(guildId: string) {
  const t = queueEndTimeouts.get(guildId);
  if (t) clearTimeout(t);
  queueEndTimeouts.delete(guildId);
}

export function hasQueueEndLeaveTimeout(guildId: string) {
  return queueEndTimeouts.has(guildId);
}

/** Call on trackStart — cancels any pending natural leave. */
export function clearPlayerLeaveTimeouts(player: any) {
  if (!player?.guildId) return;
  clearQueueEndLeaveTimeout(player.guildId);
  // Keep empty-VC pause state; only cancel queue-end leave.
}

export function wasPausedForEmptyVc(guildId: string) {
  return emptyVcPaused.has(guildId);
}

export function markPausedForEmptyVc(guildId: string) {
  emptyVcPaused.add(guildId);
}

export function clearPausedForEmptyVc(guildId: string) {
  emptyVcPaused.delete(guildId);
}

export function scheduleEmptyVcLeave(
  guildId: string,
  onFire: () => void | Promise<void>,
  ms = EMPTY_VC_GRACE_MS,
) {
  clearEmptyVcTimeout(guildId);
  const timeoutId = setTimeout(() => {
    emptyVcTimeouts.delete(guildId);
    void Promise.resolve(onFire()).catch(() => null);
  }, ms);
  emptyVcTimeouts.set(guildId, timeoutId);
}

export function scheduleQueueEndLeave(
  guildId: string,
  onFire: () => void | Promise<void>,
  ms = QUEUE_END_LEAVE_MS,
) {
  clearQueueEndLeaveTimeout(guildId);
  const timeoutId = setTimeout(() => {
    queueEndTimeouts.delete(guildId);
    void Promise.resolve(onFire()).catch(() => null);
  }, ms);
  queueEndTimeouts.set(guildId, timeoutId);
}

/** Schedule leave only if one isn't already pending (safe for idle pollers). */
export function ensureQueueEndLeave(
  guildId: string,
  onFire: () => void | Promise<void>,
  ms = QUEUE_END_LEAVE_MS,
) {
  if (queueEndTimeouts.has(guildId)) return;
  scheduleQueueEndLeave(guildId, onFire, ms);
}

/**
 * Leave VC after queue end. Riffy keeps `player.current` set after TrackEnd/queueEnd,
 * so only playing/paused/queue must block destroy — not a stale current track.
 */
export async function destroyIfStillIdle(client: any, guildId: string) {
  const stay247 = await isStay247Enabled(guildId);
  if (stay247) return;
  // Progressive playlist still loading more tracks — stay in VC.
  if (isPlaylistFilling(guildId)) return;

  const current = getPlayer(client, guildId);
  if (!current) return;
  if (current.playing || current.paused) return;
  if ((current.queue?.length ?? 0) > 0) return;

  try {
    await setIdleVoiceStatus(client, current).catch(() => null);
    current.current = null;
    current.destroy();
  } catch {
    // ignore
  }
}

export { EMPTY_VC_GRACE_MS, QUEUE_END_LEAVE_MS };
