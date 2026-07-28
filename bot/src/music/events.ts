import { icons } from '@/utils/icons';
import { buildNowPlayingPayload } from '@/commands/music/ui/buildNowPlayingUI';
import {
  getMusicSettings,
  hasMusicPanel,
  isFleetMusicPanel,
  isMusicPanelChannel,
  isStay247Enabled,
} from '@/music/db/musicDb';
import {
  cacheMusicard,
  editNowPlayingState,
  getCachedMusicard,
  renderNowPlayingCard,
  resolveMusicardBuffer,
} from '@/music/nowPlayingCard';
import { syncPanelIdle, syncPanelPlaying, fetchPanelMessage } from '@/music/panel';
import { enrichTrackFromSpotify, getEnrichedTrackInfo } from '@/music/spotifyApi';
import { handleLastfmTrackEnd, handleLastfmTrackStart } from '@/music/lastfm/manager';
import { isWorkerBot, getWorkerId, isManagerBot, isFleetMode } from '@/config/botRole';
import { syncFleetPlayerState } from '@/music/fleet/workerControl';
import {
  publishManagerFleetState,
  stopFleetStateUpdater,
  startManagerFleetStateUpdater,
  startWorkerFleetStateUpdater,
} from '@/music/fleet/managerFleetControl';
import {
  syncFleetPlayingUi,
  syncFleetPanelIdle,
  resetFleetPlayingUi,
} from '@/music/fleet/syncFleetPlayingUi';
import {
  endFleetVoiceChannelCard,
  markFleetVcCardActive,
  markFleetVcCardFinalized,
} from '@/music/fleet/fleetVcCard';
import {
  endFleetPlayReplyCard,
  markFleetPlayReplyActive,
  syncFleetPlayReplyCard,
} from '@/music/fleet/fleetPlayReply';
import { buildIdleFleetSlot } from '@/music/fleet/workerState';
import { updateFleetSlot } from '@/music/fleet/state';
import { publishFleetEvent } from '@/music/fleet/publish';
import { prefetchLyricsForSlot } from '@/music/lyrics/fetchLyricsForTrack';
import { refreshLiveLyricsForGuild } from '@/music/lyrics/liveLyrics';
import {
  clearVoiceChannelStatus,
  setIdleVoiceStatus,
  setPlayingVoiceStatus,
} from '@/music/voiceChannelStatus';
import { logger } from '@/utils/logger';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { formatTrackPlaybackError } from '@/music/trackErrors';
import { rematchStuckTrack } from '@/music/resolve';
import { isPlaylistFilling } from '@/music/playlistFillGuard';
import { rememberCurrentTrack } from '@/music/trackHistory';
import { getPlayer } from '@/music/utils';
import { syncPlayerVolumeOnly, ensureNativePlaybackRate } from '@/music/playerControls';
import { runSoundyAutoplay } from '@/music/autoplay';
import { clearNaturalEndWatch, maybeForceNaturalQueueEnd } from '@/music/forceNaturalEnd';
import {
  clearPlayerLeaveTimeouts,
  clearQueueEndLeaveTimeout,
  destroyIfStillIdle,
  ensureQueueEndLeave,
} from '@/music/leaveTimeouts';

const skipNoticeAt = new Map<string, number>();

async function sendSkipNotice(
  client: any,
  guildId: string,
  channelId: string | null | undefined,
  notice: string,
) {
  if (!channelId) return;
  const now = Date.now();
  const last = skipNoticeAt.get(guildId) ?? 0;
  // Large playlists can fail several tracks in a row — don't flood the channel.
  if (now - last < 8_000) return;
  skipNoticeAt.set(guildId, now);

  const channel = client.channels.cache.get(channelId);
  if (channel?.isTextBased?.()) {
    await channel.send(buildSimpleReply(notice, false)).catch(() => null);
  }
}

async function tryAutoplay(client: any, player: any) {
  if (player.isAutoplay !== true) return false;
  return runSoundyAutoplay(player, client.riffy);
}

export function registerMusicEvents(client: any) {
  const riffy = client.riffy;
  if (!riffy) return;

  riffy.on('playerUpdate', (player: any) => {
    if (player?._vcCardFinalized) return;

    // Missed TrackEnd/queueEnd: was playing before, now idle → leave + idle panel.
    // Skip while a progressive playlist is still filling the queue.
    if (
      player?.connected &&
      player._hadPlayback &&
      !player.playing &&
      !player.paused &&
      (player.queue?.length ?? 0) === 0 &&
      !isPlaylistFilling(player.guildId)
    ) {
      ensureQueueEndLeave(player.guildId, () => destroyIfStillIdle(client, player.guildId));
      if (!player._standardIdleSynced && !isWorkerBot()) {
        player._standardIdleSynced = true;
        player.current = null;
        void syncPanelIdle(client, player.guildId).catch(() => null);
      }
      return;
    }

    if (!player?.current || (!player.playing && !player.paused)) return;

    maybeForceNaturalQueueEnd(player);
    refreshLiveLyricsForGuild(player.guildId);
  });

  riffy.on('trackStart', async (player: any, track: any) => {
    try {
      void handleLastfmTrackStart(client, player, track).catch(() => null);
      player.queueEndedByUser = undefined;
      player._fleetIdlePanelSynced = false;
      player._standardPanelTrackKey = undefined;
      player._standardIdleSynced = false;
      player._hadPlayback = true;
      markFleetVcCardActive(player);
      markFleetPlayReplyActive(player.guildId, '0');
      clearPlayerLeaveTimeouts(player);

      rememberCurrentTrack(player, track);
      clearNaturalEndWatch(player);
      // Volume only on trackStart — do NOT reset/re-pin filters every song.
      // Soft-pinning mid-stream (two updateFilters) causes audible lag after a
      // few queued tracks. ensureNativePlaybackRate only acts if stuck / force.
      syncPlayerVolumeOnly(player);
      void ensureNativePlaybackRate(player);

      void setPlayingVoiceStatus(client, player, track);
      void enrichTrackFromSpotify(track);

      if (isWorkerBot()) {
        await syncFleetPlayerState(client, player.guildId);
        const workerId = getWorkerId();
        const info = getEnrichedTrackInfo(track);
        if (workerId && info.title) {
          void prefetchLyricsForSlot({
            guildId: player.guildId,
            workerId,
            title: info.title,
            artist: info.author ?? 'Unknown',
            album: null,
            durationMs: info.length,
            encodedTrack: track?.track ?? track?.encoded ?? null,
            isrc: track?.info?.isrc ?? null,
          });
        }
        startWorkerFleetStateUpdater(player, client);
        await syncFleetPlayingUi(client, player.guildId, {
          player,
          workerId: workerId ?? undefined,
          forceImage: true,
          vcOnly: true,
        });
        return;
      }

      const settings = await getMusicSettings(player.guildId);
      const guildHasPanel = hasMusicPanel(settings);
      const fleetPanel = isFleetMusicPanel(settings);

      if (isManagerBot() && isFleetMode()) {
        await publishManagerFleetState(client, player.guildId);
        void syncFleetPlayReplyCard(client, player.guildId, '0', {
          player,
          forceImage: true,
        }).catch(() => null);
      }

      if (isManagerBot() && isFleetMode() && guildHasPanel) {
        if (settings.panelChannelId) {
          player.textChannel = settings.panelChannelId;
        }
        if (fleetPanel) {
          const { fetchUnifiedFleetPanelMessage } = await import('@/music/fleet/fleetPanelFetch');
          const panelMessage = await fetchUnifiedFleetPanelMessage(client, player.guildId);
          if (panelMessage) player.message = panelMessage;
          resetFleetPlayingUi(player.guildId, player);
          await syncFleetPlayingUi(client, player.guildId, {
            player,
            workerId: '0',
            forceImage: true,
          });
          // Always (re)post the musicard in VC chat on start when setup panel is active.
          const { syncFleetVoiceChannelCard } = await import('@/music/fleet/fleetVcCard');
          await syncFleetVoiceChannelCard(client, player.guildId, player, '0', {
            refreshImage: true,
          }).catch(() => null);
          startManagerFleetStateUpdater(player, client);
        } else {
          await syncPanelPlaying(player, client, track);
        }
        return;
      }

      // Standard setup panel: always sync before channel-cache gates (textChannel may be uncached).
      if (guildHasPanel && !fleetPanel) {
        if (settings.panelChannelId) {
          player.textChannel = settings.panelChannelId;
        }
        const panelMessage = await fetchPanelMessage(client, player.guildId);
        if (panelMessage) player.message = panelMessage;
        const synced = await syncPanelPlaying(player, client, track);
        if (!synced) {
          logger.warn(`[Music] standard panel sync missed for guild ${player.guildId}`);
        }
        return;
      }

      const channel =
        client.channels.cache.get(player.textChannel) ??
        (await client.channels.fetch(player.textChannel).catch(() => null));
      if (!channel?.isTextBased?.()) return;

      if (isManagerBot() && isFleetMode()) {
        return;
      }

      const panelMode = isMusicPanelChannel(settings, player.textChannel);

      if (panelMode) {
        const panelMessage = await fetchPanelMessage(client, player.guildId);
        if (panelMessage) {
          player.message = panelMessage;
          await syncPanelPlaying(player, client, track);
        }
        return;
      }

      const previousMessage = player.message;
      player.message = null;

      const musicard = await renderNowPlayingCard(player, track);
      const payload = buildNowPlayingPayload(musicard, player);

      player.message = await channel.send(payload);
      cacheMusicard(player.message.id, musicard);

      if (previousMessage) {
        const prevMusicard =
          getCachedMusicard(previousMessage.id) ?? resolveMusicardBuffer(player, previousMessage);
        await editNowPlayingState(previousMessage, prevMusicard, {
          kind: 'disabled',
          label: 'Ended',
        }).catch(() => null);
      }

      if (guildHasPanel) {
        await syncPanelPlaying(player, client, track);
      }
    } catch (err) {
      logger.error('[Music] trackStart error:', err);
    }
  });

  riffy.on('queueEnd', async (player: any) => {
    void handleLastfmTrackEnd(player.guildId).catch(() => null);

    // Capture before any destroy — Discord keeps the old title until we PUT null,
    // and clearing after leave needs Manage Channels.
    const voiceChannelId = player?.voiceChannel ?? player?._lastVoiceChannelId ?? null;
    if (voiceChannelId) player._lastVoiceChannelId = voiceChannelId;

    let skipVcClear = false;

    const clearVcStatus = async () => {
      await setIdleVoiceStatus(client, player).catch(() => null);
      if (voiceChannelId) {
        await clearVoiceChannelStatus(client, voiceChannelId).catch(() => null);
      }
    };

    try {
      stopFleetStateUpdater(player);
      player._standardPanelTrackKey = undefined;

      const endedByStop = player.queueEndedByUser === 'stop';
      const stay247 = await isStay247Enabled(player.guildId);
      const filling = isPlaylistFilling(player.guildId);

      // Progressive playlist still loading — keep VC connected and wait for more tracks.
      if (filling && !endedByStop) {
        clearQueueEndLeaveTimeout(player.guildId);
        logger.info(
          `[Music] queueEnd while playlist still filling in ${player.guildId} — staying connected`,
        );
        return;
      }

      // Riffy keeps `current` after TrackEnd; clear so idle leave / UI see a finished queue.
      if (!player.playing && !player.paused && (player.queue?.length ?? 0) === 0) {
        player.current = null;
      }

      // Leave voice immediately on Stop — clear VC status first so the title doesn't stick.
      if (endedByStop && !stay247 && getPlayer(client, player.guildId)) {
        clearQueueEndLeaveTimeout(player.guildId);
        await clearVcStatus();
        skipVcClear = true;
        player.destroy();
      }

      if (isWorkerBot()) {
        if (await tryAutoplay(client, player)) {
          skipVcClear = true;
          return;
        }

        markFleetVcCardFinalized(player);
        const workerId = getWorkerId();
        if (workerId) {
          await endFleetVoiceChannelCard(player, workerId).catch(() => null);
          resetFleetPlayingUi(player.guildId, player);
          const idleSlot = buildIdleFleetSlot(workerId, client.user?.id ?? '');
          await updateFleetSlot(player.guildId, idleSlot);
          await publishFleetEvent(player.guildId, {
            type: 'WORKER_STATE',
            guildId: player.guildId,
            slot: idleSlot,
          });
        }
        if (!endedByStop && !stay247 && getPlayer(client, player.guildId)) {
          clearQueueEndLeaveTimeout(player.guildId);
          await destroyIfStillIdle(client, player.guildId);
        }
        return;
      }

      const settings = await getMusicSettings(player.guildId);
      const panelMode = isMusicPanelChannel(settings, player.textChannel);
      const guildHasPanel = hasMusicPanel(settings);

      if (isManagerBot() && isFleetMode() && isFleetMusicPanel(settings)) {
        markFleetVcCardFinalized(player);
        const idleSlot = buildIdleFleetSlot('0', client.user?.id ?? '');
        await updateFleetSlot(player.guildId, idleSlot);
        await publishFleetEvent(player.guildId, {
          type: 'WORKER_STATE',
          guildId: player.guildId,
          slot: idleSlot,
        });
        resetFleetPlayingUi(player.guildId, player);
        await endFleetVoiceChannelCard(player, '0').catch(() => null);
        await endFleetPlayReplyCard(player.guildId, '0', player).catch(() => null);
        await syncFleetPanelIdle(client, player.guildId, '0');
      }

      if (guildHasPanel && !isFleetMusicPanel(settings)) {
        player._standardIdleSynced = true;
        await syncPanelIdle(client, player.guildId);
      }

      if (!panelMode) {
        const channel = client.channels.cache.get(player.textChannel);
        const musicard = resolveMusicardBuffer(player);

        if (player.message && !player.queueEndedByUser) {
          await editNowPlayingState(player.message, musicard, {
            kind: 'disabled',
            label: 'Ended',
          }).catch(() => null);
        }

        if (await tryAutoplay(client, player)) {
          skipVcClear = true;
          return;
        }

        if (!endedByStop && !stay247 && getPlayer(client, player.guildId)) {
          clearQueueEndLeaveTimeout(player.guildId);
          await destroyIfStillIdle(client, player.guildId);
        }

        if (channel?.isTextBased?.() && !stay247 && !endedByStop) {
          await channel.send(buildSimpleReply(`${icons.music} Queue ended.`, false));
        }
        return;
      }

      if (await tryAutoplay(client, player)) {
        skipVcClear = true;
        return;
      }

      if (!endedByStop && !stay247 && getPlayer(client, player.guildId)) {
        clearQueueEndLeaveTimeout(player.guildId);
        await destroyIfStillIdle(client, player.guildId);
      }
    } catch (err) {
      logger.error('[Music] queueEnd error:', err);
    } finally {
      // Always clear the song title unless autoplay started the next track (or we already cleared).
      if (!skipVcClear) {
        const stillPlaying = Boolean(player?.current && (player.playing || player.paused));
        if (!stillPlaying) {
          await clearVcStatus();
        }
      }
    }
  });

  riffy.on('trackError', async (player: any, track: any, payload: any) => {
    const message = payload?.exception?.message ?? payload?.message ?? 'Unknown playback error';
    const title = track?.info?.title ?? 'Unknown';
    logger.error(`[Music] track error in ${player.guildId}: ${message}`, title);

    // Prefer rematch over skip — YouTube "all clients failed" / MP4 decode errors are common.
    if (!player._errorRematching && client.riffy) {
      player._errorRematching = true;
      try {
        const rematched = await rematchStuckTrack(
          client.riffy,
          track,
          track?.info?.requester ?? player.current?.info?.requester,
        );
        if (rematched && getPlayer(client, player.guildId)) {
          rematched.info = rematched.info ?? {};
          rematched.info.requester = track?.info?.requester ?? rematched.info.requester;
          try {
            player.queue.add(rematched, 0);
          } catch {
            player.queue.add(rematched);
          }
          logger.info(`[Music] Rematched errored track → ${rematched.info?.title ?? title}`);
          try {
            player.stop();
          } catch {
            // ignore
          }
          return;
        }
      } catch (err: any) {
        logger.warn(`[Music] error rematch failed: ${err?.message ?? err}`);
      } finally {
        player._errorRematching = false;
      }
    }

    const settings = await getMusicSettings(player.guildId);
    const hasQueue = (player.queue?.length ?? 0) > 0;
    const filling = isPlaylistFilling(player.guildId);
    const notice = formatTrackPlaybackError(title, message);

    const channelId = player.textChannel ?? settings.panelChannelId;
    await sendSkipNotice(client, player.guildId, channelId, notice);

    // Soundy: skip to next if queue has tracks; otherwise leave queueEnd / leave timers to clean up.
    if (hasQueue) {
      try {
        player.stop();
      } catch {
        // riffy may auto-advance on error
      }
      return;
    }

    // More playlist tracks still loading — stay connected; don't idle/destroy yet.
    if (filling) {
      clearQueueEndLeaveTimeout(player.guildId);
      logger.info(
        `[Music] trackError with empty queue while playlist filling in ${player.guildId} — waiting`,
      );
      return;
    }

    if (hasMusicPanel(settings)) {
      if (isWorkerBot()) {
        const workerId = getWorkerId();
        if (workerId) {
          const idleSlot = buildIdleFleetSlot(workerId, client.user?.id ?? '');
          await updateFleetSlot(player.guildId, idleSlot);
          await publishFleetEvent(player.guildId, {
            type: 'WORKER_STATE',
            guildId: player.guildId,
            slot: idleSlot,
          });
        } else {
          void syncFleetPlayerState(client, player.guildId);
        }
      } else if (isManagerBot() && isFleetMode() && isFleetMusicPanel(settings)) {
        stopFleetStateUpdater(player);
        const idleSlot = buildIdleFleetSlot('0', client.user?.id ?? '');
        await updateFleetSlot(player.guildId, idleSlot);
        await publishFleetEvent(player.guildId, {
          type: 'WORKER_STATE',
          guildId: player.guildId,
          slot: idleSlot,
        });
        resetFleetPlayingUi(player.guildId, player);
        await syncFleetPanelIdle(client, player.guildId, '0').catch(() => null);
      } else {
        await syncPanelIdle(client, player.guildId).catch(() => null);
      }
    }

    await setIdleVoiceStatus(client, player);
  });

  riffy.on('trackStuck', async (player: any, track: any) => {
    const title = track?.info?.title ?? 'Unknown';
    logger.warn(`[Music] track stuck in ${player.guildId}: ${title}`);

    // Give NodeLink a moment; racing stop() during its recovery causes destroy() errors.
    await new Promise((resolve) => setTimeout(resolve, 1200));

    // Prefer rematch over skip — MP4 YouTube streams often stick on NodeLink.
    if (!player._stuckRematching) {
      player._stuckRematching = true;
      try {
        const rematched = await rematchStuckTrack(
          client.riffy,
          track,
          track?.info?.requester ?? player.current?.info?.requester,
        );
        if (rematched && getPlayer(client, player.guildId)) {
          rematched.info = rematched.info ?? {};
          rematched.info.requester = track?.info?.requester ?? rematched.info.requester;
          try {
            player.queue.add(rematched, 0);
          } catch {
            player.queue.add(rematched);
          }
          logger.info(`[Music] Rematched stuck track → ${rematched.info?.title ?? title}`);
          try {
            player.stop();
          } catch {
            // ignore
          }
          return;
        }
      } catch (err: any) {
        logger.warn(`[Music] stuck rematch failed: ${err?.message ?? err}`);
      } finally {
        player._stuckRematching = false;
      }
    }

    const settings = await getMusicSettings(player.guildId);
    const hasQueue = (player.queue?.length ?? 0) > 0;
    const notice = formatTrackPlaybackError(title, 'Playback timed out');

    const channelId = player.textChannel ?? settings.panelChannelId;
    await sendSkipNotice(client, player.guildId, channelId, notice);

    if (hasQueue) {
      try {
        player.stop();
      } catch {
        // ignore
      }
      return;
    }

    if (isPlaylistFilling(player.guildId)) {
      clearQueueEndLeaveTimeout(player.guildId);
      logger.info(
        `[Music] trackStuck with empty queue while playlist filling in ${player.guildId} — waiting`,
      );
      return;
    }

    await setIdleVoiceStatus(client, player);
    if (hasMusicPanel(settings)) {
      if (isWorkerBot()) {
        const workerId = getWorkerId();
        if (workerId) {
          const idleSlot = buildIdleFleetSlot(workerId, client.user?.id ?? '');
          await updateFleetSlot(player.guildId, idleSlot);
          await publishFleetEvent(player.guildId, {
            type: 'WORKER_STATE',
            guildId: player.guildId,
            slot: idleSlot,
          });
        } else {
          void syncFleetPlayerState(client, player.guildId);
        }
      } else if (isManagerBot() && isFleetMode() && isFleetMusicPanel(settings)) {
        stopFleetStateUpdater(player);
        const idleSlot = buildIdleFleetSlot('0', client.user?.id ?? '');
        await updateFleetSlot(player.guildId, idleSlot);
        await publishFleetEvent(player.guildId, {
          type: 'WORKER_STATE',
          guildId: player.guildId,
          slot: idleSlot,
        });
        resetFleetPlayingUi(player.guildId, player);
        await syncFleetPanelIdle(client, player.guildId, '0').catch(() => null);
      } else {
        await syncPanelIdle(client, player.guildId).catch(() => null);
      }
    }
  });

  // Belt-and-suspenders: if queueEnd is delayed/missed, still clear the fleet card.
  riffy.on('trackEnd', async (player: any, _track: any, payload: any) => {
    try {
      const reason = String(payload?.reason ?? '').toUpperCase();
      if (reason === 'REPLACED') return;
      if (player.isAutoplay === true) return;
      if ((player.queue?.length ?? 0) > 0) return;
      if (player.playing || player.paused) return;
      // Progressive playlist still loading — don't idle/finalize yet.
      if (isPlaylistFilling(player.guildId)) return;

      const settings = await getMusicSettings(player.guildId);
      if (!hasMusicPanel(settings)) return;

      stopFleetStateUpdater(player);

      if (isWorkerBot()) {
        const workerId = getWorkerId();
        if (!workerId) return;
        markFleetVcCardFinalized(player);
        resetFleetPlayingUi(player.guildId, player);
        const idleSlot = buildIdleFleetSlot(workerId, client.user?.id ?? '');
        await updateFleetSlot(player.guildId, idleSlot);
        await publishFleetEvent(player.guildId, {
          type: 'WORKER_STATE',
          guildId: player.guildId,
          slot: idleSlot,
        });
        await endFleetVoiceChannelCard(player, workerId).catch(() => null);
        return;
      }

      if (isManagerBot() && isFleetMode() && isFleetMusicPanel(settings)) {
        markFleetVcCardFinalized(player);
        const idleSlot = buildIdleFleetSlot('0', client.user?.id ?? '');
        await updateFleetSlot(player.guildId, idleSlot);
        await publishFleetEvent(player.guildId, {
          type: 'WORKER_STATE',
          guildId: player.guildId,
          slot: idleSlot,
        });
        resetFleetPlayingUi(player.guildId, player);
        await endFleetVoiceChannelCard(player, '0').catch(() => null);
        await endFleetPlayReplyCard(player.guildId, '0', player).catch(() => null);
        await syncFleetPanelIdle(client, player.guildId, '0').catch(() => null);
      }
    } catch (err) {
      logger.error('[Music] trackEnd idle sync error:', err);
    }
  });
}
