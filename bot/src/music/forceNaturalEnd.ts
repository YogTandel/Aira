import { shouldForceNaturalQueueEnd } from '@/music/playerPosition';
import { logger } from '@/utils/logger';

/**
 * If Lavalink leaves the player "playing" at the stream end without TrackEnd
 * (loop Off, empty queue), stop once so queueEnd / idle UI can run.
 */
export function maybeForceNaturalQueueEnd(player: any): boolean {
  if (!shouldForceNaturalQueueEnd(player)) return false;
  if (player._naturalEndForced) return false;

  player._naturalEndForced = true;
  player._endStallPosition = undefined;
  player._endStallSince = undefined;

  try {
    logger.info(`[Music] forcing stop after stalled track end in ${player.guildId}`);
    player.stop();
  } catch (err: any) {
    logger.warn(
      `[Music] force natural end stop failed in ${player.guildId}: ${err?.message ?? err}`,
    );
    try {
      player.playing = false;
    } catch {
      // ignore
    }
  }

  return true;
}

export function clearNaturalEndWatch(player: any) {
  if (!player) return;
  player._naturalEndForced = false;
  player._endStallPosition = undefined;
  player._endStallSince = undefined;
}
