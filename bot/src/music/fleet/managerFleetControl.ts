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
  type MusicFilterId,
} from '@/music/playerControls';
import { toggleFavorite } from '@/music/favorites';
import { isStay247Enabled } from '@/music/db/musicDb';
import { getPlayer } from '@/music/utils';
import { isManagerBot } from '@/config/botRole';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import { publishFleetEvent } from '@/music/fleet/publish';
import { updateFleetSlot } from '@/music/fleet/state';
import { destroyGuildPlayer } from '@/music/playerConnection';
import { syncFleetPlayingUi, resetFleetPlayingUi, syncFleetPanelIdle } from '@/music/fleet/syncFleetPlayingUi';
import { syncFleetPlayReplyCard } from '@/music/fleet/fleetPlayReply';
import { maybeForceNaturalQueueEnd } from '@/music/forceNaturalEnd';
import { destroyIfStillIdle, ensureQueueEndLeave } from '@/music/leaveTimeouts';
import { logger } from '@/utils/logger';

const SEEK_STEP_MS = 10_000;
const VOLUME_STEP = 10;
const FLEET_STATE_INTERVAL_MS = 3_000;

export async function publishManagerFleetState(client: any, guildId: string) {
  if (!isManagerBot()) return;

  const player = getPlayer(client, guildId);
  const slot = player
    ? buildFleetSlotFromPlayer('0', guildId, client, player)
    : buildIdleFleetSlot('0', client.user?.id ?? '');

  await updateFleetSlot(guildId, slot);
  await publishFleetEvent(guildId, { type: 'WORKER_STATE', guildId, slot });
}

export function stopFleetStateUpdater(player: any) {
  if (player?._fleetStateTimer) {
    clearInterval(player._fleetStateTimer);
    player._fleetStateTimer = null;
  }
}

/** Workers publish Redis state only — never edit Discord messages they did not send. */
export function startWorkerFleetStateUpdater(player: any, client: any) {
  stopFleetStateUpdater(player);

  player._fleetStateTimer = setInterval(() => {
    if (!player?.connected) return;

    maybeForceNaturalQueueEnd(player);

    const active = Boolean(player.playing || player.paused);
    if (player.current && active) {
      void setPlayingVoiceStatus(client, player, player.current);
    }

    if (!active && (player.queue?.length ?? 0) === 0) {
      void setIdleVoiceStatus(client, player).catch(() => null);
      void import('@/music/fleet/workerControl').then(({ syncFleetPlayerState }) =>
        syncFleetPlayerState(client, player.guildId).catch(() => null),
      );
      // queueEnd missed / race — still leave VC after the normal grace period.
      if (player._hadPlayback) {
        ensureQueueEndLeave(player.guildId, () => destroyIfStillIdle(client, player.guildId));
      }
      return;
    }

    void import('@/music/fleet/workerControl').then(({ syncFleetPlayerState }) =>
      syncFleetPlayerState(client, player.guildId).catch(() => null),
    );
    void syncFleetPlayingUi(client, player.guildId, { player, vcOnly: true }).catch(() => null);
  }, FLEET_STATE_INTERVAL_MS);
}

/** Main Aira slot 0 — keep Redis + fleet panel progress in sync. */
export function startManagerFleetStateUpdater(player: any, client: any) {
  stopFleetStateUpdater(player);

  player._fleetStateTimer = setInterval(() => {
    if (!player?.connected) return;

    maybeForceNaturalQueueEnd(player);

    const active = Boolean(player.playing || player.paused);
    if (player.current && active) {
      void setPlayingVoiceStatus(client, player, player.current);
    }

    // Song finished but queueEnd missed / race — force idle panel + clear VC title.
    if (!active && (player.queue?.length ?? 0) === 0) {
      void setIdleVoiceStatus(client, player).catch(() => null);
      void publishManagerFleetState(client, player.guildId);
      if (!player._fleetIdlePanelSynced) {
        player._fleetIdlePanelSynced = true;
        void syncFleetPanelIdle(client, player.guildId, '0').catch(() => null);
      }
      if (player._hadPlayback) {
        ensureQueueEndLeave(player.guildId, () => destroyIfStillIdle(client, player.guildId));
      }
      return;
    }

    player._fleetIdlePanelSynced = false;

    void publishManagerFleetState(client, player.guildId);
    void syncFleetPlayingUi(client, player.guildId, { player }).catch(() => null);
    void syncFleetPlayReplyCard(client, player.guildId, '0', { player }).catch(() => null);
  }, FLEET_STATE_INTERVAL_MS);
}

export async function handleManagerFleetControl(
  client: any,
  options: {
    guildId: string;
    action: string;
    userId?: string;
    extra?: Record<string, unknown>;
    waitForReply?: boolean;
  },
) {
  const { guildId, action, userId, extra, waitForReply = true } = options;
  const player = getPlayer(client, guildId);

  if (!player && action !== 'queue') {
    return { ok: false, error: 'No active player in this guild.' };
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
        await publishManagerFleetState(client, guildId);
        return { ok: true, message: isLast ? 'Skipped (queue empty).' : 'Skipped.' };
      }
      case 'previous':
        if (!playPreviousTrack(player)) {
          return { ok: false, error: 'No previous track.' };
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
        stopFleetStateUpdater(player);

        const { endFleetVoiceChannelCard, markFleetVcCardFinalized } = await import(
          '@/music/fleet/fleetVcCard'
        );
        const { endFleetPlayReplyCard } = await import('@/music/fleet/fleetPlayReply');
        markFleetVcCardFinalized(player);
        void endFleetVoiceChannelCard(player, '0').catch(() => null);
        void endFleetPlayReplyCard(guildId, '0', player).catch(() => null);

        const idleSlot = buildIdleFleetSlot('0', client.user?.id ?? '');
        await updateFleetSlot(guildId, idleSlot);
        await publishFleetEvent(guildId, { type: 'WORKER_STATE', guildId, slot: idleSlot });

        const stay247 = await isStay247Enabled(guildId);
        if (stay247) {
          await stopPlaybackClearQueue(client, player, false);
        } else {
          void setIdleVoiceStatus(client, player).catch(() => null);
          player.destroy();
        }

        resetFleetPlayingUi(guildId, player);
        void syncFleetPanelIdle(client, guildId, '0').catch(() => null);
        return { ok: true, message: 'Stopped and cleared the queue.' };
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
          return { ok: false, error: 'Queue is empty.' };
        }
        break;
      case 'filter': {
        const filterId = (extra?.filterId as MusicFilterId) ?? 'none';
        await applyMusicFilter(player, filterId);
        break;
      }
      case 'queue': {
        if (!player) {
          return { ok: false, error: 'Nothing is playing.' };
        }
        const guild = client.guilds.cache.get(guildId);
        const page = typeof extra?.page === 'number' ? extra.page : 0;
        const payload = buildQueueReply(guild, player, page, 'music:fleet:queue');
        return {
          ok: Boolean(payload),
          error: payload ? undefined : 'Nothing is playing.',
          data: payload,
        };
      }
      case 'favorite': {
        const track = player?.current;
        if (!track || !userId) {
          return { ok: false, error: 'Nothing is playing.' };
        }
        const result = await toggleFavorite(userId, track);
        const title = track.info?.title ?? 'this track';
        return {
          ok: result.ok,
          message: result.ok
            ? result.favorited
              ? `${icons.music} Added **${title}** to your favorites.`
              : `${icons.music} Removed **${title}** from your favorites.`
            : 'Could not update favorites.',
        };
      }
      case 'clearqueue': {
        if (!player?.queue) {
          return { ok: false, error: 'Queue is already empty.' };
        }
        player.queue.clear();
        await publishManagerFleetState(client, guildId);
        return { ok: true, message: 'Queue cleared (now playing kept).' };
      }
      default:
        return { ok: false, error: `Unknown action: ${action}` };
    }

    await publishManagerFleetState(client, guildId);
    return { ok: true };
  } catch (err: any) {
    logger.error('[Fleet] manager local control error:', err);
    return { ok: false, error: err?.message ?? 'Control failed.' };
  }
}

export async function disconnectManagerFleetPlayer(client: any, guildId: string) {
  const player = getPlayer(client, guildId);
  if (player) {
    await setIdleVoiceStatus(client, player);
    await destroyGuildPlayer(client, guildId);
  }

  const stay247 = await isStay247Enabled(guildId);
  if (!stay247 && player) {
    player.destroy();
  }

  await publishManagerFleetState(client, guildId);
  resetFleetPlayingUi(guildId, player ?? undefined);
  await syncFleetPanelIdle(client, guildId, '0').catch(() => null);
}
