import { preparePlayerForPlay } from '@/music/playerControls';
import { getOrCreateMusicPlayer, getPlayer } from '@/music/utils';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { logger } from '@/utils/logger';

export function isPlayerConnected(player: any) {
  return Boolean(player?.connected);
}

export async function waitForPlayerConnection(player: any, timeoutMs = 4000) {
  if (!player) return false;
  if (isPlayerConnected(player)) return true;

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    if (isPlayerConnected(player)) return true;
  }

  return false;
}

export async function destroyGuildPlayer(client: any, guildId: string) {
  const player = getPlayer(client, guildId);
  if (!player) return;

  try {
    await setIdleVoiceStatus(client, player).catch(() => null);
    player.destroy();
  } catch {
    // ignore teardown errors
  }
}

/**
 * Riffy play() already waits for voice credentials and node confirmation.
 * Only retry once if the first attempt races a fresh connection.
 */
export async function startPlayerPlayback(
  client: any,
  player: any,
  guildId: string,
  voiceChannelId: string,
  textChannelId: string,
) {
  let active = player;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // Soft sync only — force clearFilters before play causes song-start lag.
      await preparePlayerForPlay(active);
      await active.play();
      return { ok: true as const, player: active };
    } catch (err: any) {
      const message = err?.message ?? String(err);
      if (
        !message.includes('not initiated') &&
        !message.includes('connection') &&
        !message.includes('Queue is empty')
      ) {
        throw err;
      }

      logger.warn(`[Music] play() before voice ready (attempt ${attempt + 1}): ${message}`);

      if (attempt === 0) {
        await destroyGuildPlayer(client, guildId);
        active = getOrCreateMusicPlayer(client, guildId, voiceChannelId, textChannelId);
        if (!active) break;
        await waitForPlayerConnection(active, 2500);
      }
    }
  }

  await destroyGuildPlayer(client, guildId);
  return { ok: false as const };
}
