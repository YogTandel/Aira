import { preparePlayerForPlay } from '@/music/playerControls';
import { getOrCreateMusicPlayer, getPlayer } from '@/music/utils';
import { setIdleVoiceStatus } from '@/music/voiceChannelStatus';
import { logger } from '@/utils/logger';

export function isPlayerConnected(player: any) {
  return Boolean(player?.connected);
}

function isConnectionPending(player: any) {
  if (!player) return false;
  if (player.connected) return false;
  // Riffy/NodeLink may expose establishing while Discord voice handshake is in flight.
  return Boolean(player.connection?.establishing || player.voiceChannel);
}

export async function waitForPlayerConnection(player: any, timeoutMs = 8_000) {
  if (!player) return false;
  if (isPlayerConnected(player)) return true;

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 75));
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

function isVoiceNotReadyError(message: string) {
  const lower = message.toLowerCase();
  return (
    lower.includes('not initiated') ||
    lower.includes('connection is not') ||
    (lower.includes('voice') && lower.includes('ready')) ||
    lower.includes('createconnection') ||
    // Riffy's Player.connection is nulled out by destroy(); if voiceStateUpdate's
    // "bot kicked" handler tears down the player concurrently mid-handshake (e.g. the
    // Discord voice handshake stalls/gets force-reset right after a container restart),
    // play() throws this raw TypeError instead of its usual "not initiated" Error.
    lower.includes("evaluating 'this.connection")
  );
}

/**
 * Ensure Discord voice is up, then play.
 * Avoid destroy/recreate races while the handshake is still in progress.
 */
export async function startPlayerPlayback(
  client: any,
  player: any,
  guildId: string,
  voiceChannelId: string,
  textChannelId: string,
) {
  let active = player;

  // Fresh createConnection() needs VoiceState/Server updates before play().
  if (!isPlayerConnected(active)) {
    const ready = await waitForPlayerConnection(active, 8_000);
    if (!ready) {
      logger.warn(
        `[Music] voice not ready after wait in ${guildId} (channel ${voiceChannelId})`,
      );
    }
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      // Player may have been destroyed concurrently — e.g. Discord force-resets the
      // bot's voice state mid-handshake and voiceMonitor's "bot kicked" handler tears
      // the player down. destroy() nulls out `connection`, and calling play() on that
      // crashes Riffy with a raw TypeError instead of a catchable Error. Detect it here
      // and recreate rather than let it reach active.play().
      if (!active?.connection) {
        active = getOrCreateMusicPlayer(client, guildId, voiceChannelId, textChannelId);
        if (!active) break;
        await waitForPlayerConnection(active, 8_000);
      }

      if (!isPlayerConnected(active)) {
        await waitForPlayerConnection(active, attempt === 0 ? 4_000 : 6_000);
      }

      await preparePlayerForPlay(active);
      await active.play();
      return { ok: true as const, player: active };
    } catch (err: any) {
      const message = err?.message ?? String(err);

      if (message.includes('Queue is empty')) {
        logger.warn(`[Music] play() with empty queue in ${guildId}`);
        return { ok: false as const };
      }

      if (!isVoiceNotReadyError(message)) {
        throw err;
      }

      logger.warn(`[Music] play() before voice ready (attempt ${attempt + 1}/3): ${message}`);

      if (attempt >= 2) break;

      // Prefer waiting on the same join — destroy mid-handshake causes more races.
      if (isConnectionPending(active)) {
        await waitForPlayerConnection(active, 5_000);
        continue;
      }

      await destroyGuildPlayer(client, guildId);
      active = getOrCreateMusicPlayer(client, guildId, voiceChannelId, textChannelId);
      if (!active) break;
      await waitForPlayerConnection(active, 8_000);
    }
  }

  await destroyGuildPlayer(client, guildId);
  return { ok: false as const };
}
