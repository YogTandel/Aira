/**
 * Soundy-style leave timers: empty-VC pause grace + delayed destroy after queue end.
 */

const EMPTY_VC_GRACE_MS = 30_000;
const QUEUE_END_LEAVE_MS = 60_000;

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

export { EMPTY_VC_GRACE_MS, QUEUE_END_LEAVE_MS };
