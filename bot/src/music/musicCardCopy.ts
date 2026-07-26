/** Idle musicard title — same for fleet + standard panels. */
export const IDLE_TRACK_NAME = 'Nothing Playing';

/** Idle subtitle with slash + prefix play shortcut. */
export function idlePlayHint(prefix: string) {
  const p = prefix?.trim() || '.';
  return `Queue up a track with /play or ${p}p`;
}

/** Fleet worker idle subtitle (keeps player name as the card title). */
export function fleetIdleArtistLine(prefix: string) {
  return `Nothing Playing · ${idlePlayHint(prefix)}`;
}
