import { logger } from '@/utils/logger';
import { getOrCreateMusicPlayer, getPlayer } from '@/music/utils';

export function isPlayerConnected(player: any) {
  return Boolean(player?.connected);
}

export async function waitForPlayerConnection(player: any, timeoutMs = 8000) {
  if (!player) return false;
  if (isPlayerConnected(player)) return true;

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (isPlayerConnected(player)) return true;
  }

  return false;
}

export function destroyGuildPlayer(client: any, guildId: string) {
  const player = getPlayer(client, guildId);
  if (!player) return;

  try {
    player.destroy();
  } catch {
    // ignore teardown errors
  }
}

/**
 * Riffy needs VOICE_STATE_UPDATE + VOICE_SERVER_UPDATE before play().
 * Wait, then recreate the connection once if the player is stuck.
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
    if (await waitForPlayerConnection(active, attempt === 0 ? 5000 : 8000)) {
      try {
        await active.play();
        return { ok: true as const, player: active };
      } catch (err: any) {
        const message = err?.message ?? String(err);
        if (!message.includes('not initiated') && !message.includes('connection')) {
          throw err;
        }
        logger.warn(`[Music] play() before voice ready (attempt ${attempt + 1}): ${message}`);
      }
    } else {
      logger.warn(`[Music] Voice connection not ready (attempt ${attempt + 1}) for guild ${guildId}`);
    }

    destroyGuildPlayer(client, guildId);
    active = getOrCreateMusicPlayer(client, guildId, voiceChannelId, textChannelId);
    if (!active) break;
  }

  destroyGuildPlayer(client, guildId);
  return { ok: false as const };
}
