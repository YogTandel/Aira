/**
 * Lavalink player volume uses 0–1000 where 100 ≈ “unity”.
 * Current YouTube/SoundCloud streams often need a boost above 100 to match
 * Discord’s perceived loudness of older playback.
 */
export const DEFAULT_PLAYER_VOLUME = 150;
export const MAX_PLAYER_VOLUME = 200;

export function clampPlayerVolume(value: number) {
  if (!Number.isFinite(value)) return DEFAULT_PLAYER_VOLUME;
  return Math.max(0, Math.min(MAX_PLAYER_VOLUME, Math.round(value)));
}

export function getPlayerVolumePercent(player: any) {
  return clampPlayerVolume(player?.volume ?? DEFAULT_PLAYER_VOLUME);
}

export function setPlayerVolume(player: any, volume?: number) {
  if (!player?.setVolume) return DEFAULT_PLAYER_VOLUME;
  const clamped = clampPlayerVolume(volume ?? player.volume ?? DEFAULT_PLAYER_VOLUME);
  player.setVolume(clamped);
  return clamped;
}
