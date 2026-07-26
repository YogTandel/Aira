import { icons } from '@/utils/icons';
import { buildQueueReply } from '@/music/queueDisplay';
import { shufflePlayerQueue } from '@/music/shuffleQueue';
import { playPreviousTrack } from '@/music/trackHistory';
import { stopPlaybackClearQueue } from '@/music/voiceMonitor';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import {
  adjustVolume,
  applyMusicFilter,
  cycleLoop,
  getPlayerControlState,
  type MusicFilterId,
} from '@/music/playerControls';
import { toggleFavorite } from '@/music/favorites';
import { trackFromPlayer } from '@/music/playlists';
import { isStay247Enabled } from '@/music/db/musicDb';
import { getPlayer } from '@/music/utils';
import type { FleetCommand } from '@/music/fleet/protocol';
import { publishFleetEvent } from '@/music/fleet/publish';
import { updateFleetSlot } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import { getWorkerId } from '@/config/botRole';
import { playMusicFromQuery } from '@/music/playMusic';
import { logger } from '@/utils/logger';

const SEEK_STEP_MS = 10_000;
const VOLUME_STEP = 10;

async function publishSlotState(client: any, guildId: string, player: any) {
  const workerId = getWorkerId();
  if (!workerId) return;

  const slot = player
    ? buildFleetSlotFromPlayer(workerId, guildId, client, player)
    : buildIdleFleetSlot(workerId, client.user?.id ?? '');

  await updateFleetSlot(guildId, slot);
  await publishFleetEvent(guildId, { type: 'WORKER_STATE', guildId, slot });
}

async function publishResult(
  guildId: string,
  requestId: string,
  payload: {
    ok: boolean;
    error?: string;
    reason?: string;
    title?: string;
    count?: number;
    resultType?: 'track' | 'playlist';
    queued?: boolean;
    uri?: string;
    artworkUrl?: string;
    durationMs?: number;
    queuePosition?: number;
    message?: string;
    data?: unknown;
  },
) {
  const workerId = getWorkerId();
  if (!workerId) return;

  await publishFleetEvent(guildId, {
    type: 'COMMAND_RESULT',
    guildId,
    requestId,
    workerId,
    ...payload,
  });
}

export async function handleFleetControl(
  client: any,
  command: Extract<FleetCommand, { type: 'CONTROL' }>,
) {
  const { guildId, action, requestId, userId, extra } = command;
  const player = getPlayer(client, guildId);

  if (!player && action !== 'queue') {
    await publishResult(guildId, requestId, {
      ok: false,
      error: 'No active player in this guild.',
    });
    return;
  }

  try {
    switch (action) {
      case 'pause':
        player.pause(true);
        if (player.current) void setPlayingVoiceStatus(client, player, player.current);
        break;
      case 'resume':
        player.pause(false);
        if (player.current) void setPlayingVoiceStatus(client, player, player.current);
        break;
      case 'skip': {
        const isLast = !player.queue?.length;
        player.queueEndedByUser = 'skip';
        player.stop();
        await publishResult(guildId, requestId, {
          ok: true,
          message: isLast ? 'Skipped (queue empty).' : 'Skipped.',
        });
        await publishSlotState(client, guildId, player);
        return;
      }
      case 'previous':
        if (!playPreviousTrack(player)) {
          await publishResult(guildId, requestId, { ok: false, error: 'No previous track.' });
          return;
        }
        break;
      case 'forward': {
        const duration = player.current?.info?.duration ?? 0;
        const position = player.position ?? 0;
        const nextPos = Math.min(
          duration > 0 ? duration - 1000 : position + SEEK_STEP_MS,
          position + SEEK_STEP_MS,
        );
        if (typeof player.seek === 'function' && nextPos > position) player.seek(nextPos);
        break;
      }
      case 'replay': {
        const position = player.position ?? 0;
        if (position > 3000 && typeof player.seek === 'function') {
          player.seek(0);
        } else {
          player.queueEndedByUser = 'replay';
          player.stop();
        }
        break;
      }
      case 'stop': {
        player.queueEndedByUser = 'stop';
        const { endFleetVoiceChannelCard, markFleetVcCardFinalized } =
          await import('@/music/fleet/fleetVcCard');
        const workerId = getWorkerId();

        if (player._fleetStateTimer) {
          clearInterval(player._fleetStateTimer);
          player._fleetStateTimer = null;
        }
        markFleetVcCardFinalized(player);
        if (workerId) {
          void endFleetVoiceChannelCard(player, workerId).catch(() => null);
        }

        // Publish idle immediately so manager never rebuilds a playing card from Redis.
        await publishSlotState(client, guildId, null);

        const stay247 = await isStay247Enabled(guildId);
        if (stay247) {
          await stopPlaybackClearQueue(client, player, false);
        } else {
          void setIdleVoiceStatus(client, player).catch(() => null);
          player.destroy();
        }

        await publishResult(guildId, requestId, { ok: true, message: 'Stopped.' });
        return;
      }
      case 'voldown':
        adjustVolume(player, -VOLUME_STEP);
        break;
      case 'volup':
        adjustVolume(player, VOLUME_STEP);
        break;
      case 'loop':
        cycleLoop(player);
        break;
      case 'shuffle':
        if (!shufflePlayerQueue(player)) {
          await publishResult(guildId, requestId, { ok: false, error: 'Queue is empty.' });
          return;
        }
        break;
      case 'filter': {
        const filterId = (extra?.filterId as MusicFilterId) ?? 'none';
        await applyMusicFilter(player, filterId);
        break;
      }
      case 'queue': {
        if (!player) {
          await publishResult(guildId, requestId, { ok: false, error: 'Nothing is playing.' });
          return;
        }
        const guild = client.guilds.cache.get(guildId);
        const page = typeof extra?.page === 'number' ? extra.page : 0;
        const payload = buildQueueReply(guild, player, page, 'music:fleet:queue');
        await publishResult(guildId, requestId, {
          ok: Boolean(payload),
          error: payload ? undefined : 'Nothing is playing.',
          data: payload,
        });
        return;
      }
      case 'favorite': {
        const track = player?.current;
        if (!track || !userId) {
          await publishResult(guildId, requestId, { ok: false, error: 'Nothing is playing.' });
          return;
        }
        const result = await toggleFavorite(userId, track);
        const title = track.info?.title ?? 'this track';
        await publishResult(guildId, requestId, {
          ok: result.ok,
          message: result.ok
            ? result.favorited
              ? `${icons.music} Added **${title}** to your favorites.`
              : `${icons.music} Removed **${title}** from your favorites.`
            : 'Could not update favorites.',
        });
        return;
      }
      case 'clearqueue': {
        if (!player?.queue) {
          await publishResult(guildId, requestId, { ok: false, error: 'Queue is already empty.' });
          return;
        }
        player.queue.clear();
        await publishResult(guildId, requestId, {
          ok: true,
          message: 'Queue cleared (now playing kept).',
        });
        await publishSlotState(client, guildId, player);
        return;
      }
      default:
        await publishResult(guildId, requestId, { ok: false, error: `Unknown action: ${action}` });
        return;
    }

    await publishResult(guildId, requestId, { ok: true });
    await publishSlotState(client, guildId, player);
  } catch (err: any) {
    logger.error('[Fleet] control error:', err);
    await publishResult(guildId, requestId, {
      ok: false,
      error: err?.message ?? 'Control failed.',
    });
  }
}

export async function handleFleetPlay(
  client: any,
  command: Extract<FleetCommand, { type: 'PLAY' }>,
) {
  const { guildId, voiceChannelId, textChannelId, query, requesterId, requestId } = command;

  try {
    // Defense: never start in guild B while this worker already plays in guild A.
    const riffy = (client as any).riffy;
    const players: Map<string, any> | undefined = riffy?.players;
    if (players?.forEach) {
      let busyElsewhere = false;
      players.forEach((otherPlayer: any, otherGuildId: string) => {
        if (otherGuildId === guildId) return;
        if (
          otherPlayer?.connected &&
          otherPlayer.current &&
          (otherPlayer.playing || otherPlayer.paused)
        ) {
          busyElsewhere = true;
        }
      });
      if (busyElsewhere) {
        await publishResult(guildId, requestId, {
          ok: false,
          reason: 'all_busy',
          error: 'This player is already busy in another server.',
        });
        return;
      }
    }

    const guild = client.guilds.cache.get(guildId);
    const member = guild?.members.cache.get(requesterId);
    const requester = member?.user ?? { id: requesterId };

    const result = await playMusicFromQuery({
      client,
      guildId,
      voiceChannelId,
      textChannelId,
      query,
      requester,
      useTextMessage: false,
    });

    const player = getPlayer(client, guildId);
    await publishSlotState(client, guildId, player);

    if (!result.ok) {
      await publishResult(guildId, requestId, { ok: false, reason: result.reason });
      return;
    }

    await publishResult(guildId, requestId, {
      ok: true,
      title: result.title,
      count: result.count,
      resultType: result.type,
      queued: result.queued,
      uri: result.uri,
      artworkUrl: result.artworkUrl,
      durationMs: result.durationMs,
      queuePosition: result.queuePosition,
    });
  } catch (err: any) {
    logger.error('[Fleet] play error:', err);
    await publishResult(guildId, requestId, { ok: false, error: err?.message ?? 'Play failed.' });
  }
}

export async function handleFleetDisconnect(
  client: any,
  command: Extract<FleetCommand, { type: 'DISCONNECT' }>,
) {
  const { guildId, requestId } = command;
  const player = getPlayer(client, guildId);

  if (player) {
    await setIdleVoiceStatus(client, player);
    player.destroy();
  }

  const workerId = getWorkerId();
  if (workerId) {
    await publishFleetEvent(guildId, {
      type: 'WORKER_STATE',
      guildId,
      slot: {
        workerId,
        botUserId: client.user?.id ?? '',
        status: 'idle',
        voiceChannelId: null,
        voiceChannelName: null,
        trackTitle: null,
        trackAuthor: null,
        trackAlbum: null,
        trackArtUrl: null,
        trackRequester: null,
        positionMs: 0,
        durationMs: 0,
        memberCount: 0,
        paused: false,
        loop: 'none',
        volume: 100,
        updatedAt: Date.now(),
      },
    });
  }

  await publishResult(guildId, requestId, { ok: true, message: 'Disconnected.' });
}

export async function syncFleetPlayerState(client: any, guildId: string) {
  const player = getPlayer(client, guildId);
  await publishSlotState(client, guildId, player ?? null);
}

export async function publishWorkerReady(client: any) {
  const workerId = getWorkerId();
  if (!workerId || !client.user?.id) return;

  await publishFleetEvent('global', {
    type: 'WORKER_READY',
    workerId,
    botUserId: client.user.id,
  });
}
