/**
 * Progressive playlist loads start playback with a small preload, then fill
 * the rest in the background. Instant queue-end leave must not destroy the
 * player while that fill is still running.
 */

const fillingGuilds = new Set<string>();

export function markPlaylistFilling(guildId: string) {
  if (!guildId) return;
  fillingGuilds.add(guildId);
}

export function clearPlaylistFilling(guildId: string) {
  if (!guildId) return;
  fillingGuilds.delete(guildId);
}

export function isPlaylistFilling(guildId: string) {
  return Boolean(guildId) && fillingGuilds.has(guildId);
}
