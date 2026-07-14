import { normalizeLoopMode } from '@/music/playerControls';

/** Lavalink-reported stream duration (not Spotify display meta). */
export function getStreamDurationMs(player: any) {
  const info = player?.current?.info;
  const length = Number(info?.length ?? info?.duration ?? 0);
  return length > 0 ? length : 0;
}

/** Live playback position with interpolation between Lavalink playerUpdate events. */
export function getPlayerPositionMs(player: any) {
  if (!player) return 0;

  const position = Number(player.position) || 0;
  if (player.paused || !player.playing) return position;

  const timestamp = Number(player.timestamp) || 0;
  if (!timestamp) return position;

  const elapsed = Math.max(0, Date.now() - timestamp);
  // Prefer catalog/display length when the rematch stream is a long wrong mix,
  // so progress saturates at e.g. 4:54 instead of dragging toward 14:32.
  const catalog = Number(player.current?.spotifyMeta?.length ?? 0);
  const stream = getStreamDurationMs(player);
  const duration =
    catalog > 0 && stream > 0 && (stream / catalog >= 1.35 || stream - catalog >= 90_000)
      ? catalog
      : stream || catalog;

  const estimated = position + elapsed;
  if (duration > 0) return Math.min(duration, estimated);
  return estimated;
}

function getEffectiveEndDurationMs(player: any) {
  const catalog = Number(player?.current?.spotifyMeta?.length ?? 0);
  const stream = getStreamDurationMs(player);
  if (catalog > 0 && stream > 0 && (stream / catalog >= 1.35 || stream - catalog >= 90_000)) {
    return catalog;
  }
  return stream || catalog;
}

/**
 * True when loop/autoplay are off, queue empty, and Lavalink position has been
 * stuck at/near track end without advancing (missed TrackEnd / stuck player).
 */
export function shouldForceNaturalQueueEnd(player: any, stallMs = 3_000): boolean {
  if (!player?.current || !player.playing || player.paused) return false;
  if ((player.queue?.length ?? 0) > 0) return false;
  if (normalizeLoopMode(player.loop) !== 'none') return false;
  if (player.isAutoplay === true) return false;

  const duration = getEffectiveEndDurationMs(player);
  if (duration <= 0) return false;

  const position = Number(player.position) || 0;
  if (position < duration - 750) {
    player._endStallPosition = undefined;
    player._endStallSince = undefined;
    return false;
  }

  if (player._endStallPosition !== position) {
    player._endStallPosition = position;
    player._endStallSince = Date.now();
    return false;
  }

  const since = Number(player._endStallSince) || Date.now();
  return Date.now() - since >= stallMs;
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
