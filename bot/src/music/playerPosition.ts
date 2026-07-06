/** Live playback position with interpolation between Lavalink playerUpdate events. */
export function getPlayerPositionMs(player: any) {
  if (!player) return 0;

  const position = Number(player.position) || 0;
  if (player.paused || !player.playing) return position;

  const timestamp = Number(player.timestamp) || 0;
  if (!timestamp) return position;

  const elapsed = Math.max(0, Date.now() - timestamp);
  const duration =
    player.current?.info?.length ??
    player.current?.info?.duration ??
    0;

  const estimated = position + elapsed;
  if (duration > 0) return Math.min(duration, estimated);
  return estimated;
}

/** Interpolate fleet slot position from the last Redis publish timestamp. */
export function getSlotPositionMs(slot: {
  positionMs?: number;
  durationMs?: number;
  paused?: boolean;
  updatedAt?: number;
}) {
  const position = slot.positionMs ?? 0;
  if (slot.paused) return position;

  const updatedAt = slot.updatedAt ?? 0;
  if (!updatedAt) return position;

  const age = Math.max(0, Date.now() - updatedAt);
  if (age > 30_000) return position;

  const estimated = position + age;
  const duration = slot.durationMs ?? 0;
  if (duration > 0) return Math.min(duration, estimated);
  return estimated;
}
