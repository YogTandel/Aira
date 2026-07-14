import { getMusicSettings, isFleetMusicPanel } from '@/music/db/musicDb';
import { syncFleetVoiceChannelCard } from '@/music/fleet/fleetVcCard';
import {
  didFleetSlotTrackChange,
  markFleetSlotUi,
  markFleetUiRefreshed,
  resetFleetPanelUi,
  resetFleetSlotPanelUi,
  resetFleetVcUi,
  shouldRefreshFleetControls,
  shouldRefreshFleetImage,
  shouldRefreshFleetSlotImage,
} from '@/music/fleet/fleetUiSync';
import { clearFleetCardCache } from '@/music/fleet/fleetCardCache';
import { renderUnifiedFleetPanel } from '@/music/fleet/masterPanel';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import { playerBotId } from '@/music/fleet/guildWorkers';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { getFleetState } from '@/music/fleet/state';
import { getPlayer } from '@/music/utils';
import { isManagerBot } from '@/config/botRole';

function isIdleSlot(slot: FleetSlot | undefined) {
  return !slot?.trackTitle || slot.status === 'idle';
}

function isActivelyPlaying(player: any) {
  return Boolean(player && (player.playing || player.paused));
}

function hasQueuedTracks(player: any) {
  return (player?.queue?.length ?? 0) > 0;
}

async function resolveSlot(
  client: any,
  guildId: string,
  workerId: WorkerId,
  player?: any,
): Promise<FleetSlot | undefined> {
  if (player) {
    if (isActivelyPlaying(player)) {
      return buildFleetSlotFromPlayer(workerId, guildId, client, player);
    }
    // Queue finished — never resurface a stale Redis "playing" card.
    if (!hasQueuedTracks(player)) {
      return buildIdleFleetSlot(workerId, playerBotId(workerId));
    }
  }

  if (workerId === '0' && isManagerBot()) {
    const localPlayer = getPlayer(client, guildId);
    if (isActivelyPlaying(localPlayer)) {
      return buildFleetSlotFromPlayer('0', guildId, client, localPlayer);
    }
    // Destroyed or stopped with nothing next — ignore stale Redis playing state.
    if (!localPlayer || !hasQueuedTracks(localPlayer)) {
      return buildIdleFleetSlot('0', playerBotId('0'));
    }
  }

  const state = await getFleetState(guildId);
  return state.slots.find((slot) => slot.workerId === workerId);
}

/** Instant idle panel for one player card. */
export async function syncFleetPanelIdle(
  client: any,
  guildId: string,
  workerId: WorkerId = '0',
) {
  const settings = await getMusicSettings(guildId);
  if (!isFleetMusicPanel(settings)) return;

  resetFleetSlotPanelUi(guildId, workerId);
  clearFleetCardCache(guildId, workerId);
  const idleSlot = buildIdleFleetSlot(workerId, playerBotId(workerId));

  const rendered = await renderUnifiedFleetPanel(client, guildId, {
    refreshImage: true,
    forcePanelUpdate: true,
    imageWorkerIds: [workerId],
    slotOverrides: { [workerId]: idleSlot },
  });
  markFleetSlotUi(guildId, workerId, idleSlot, {
    image: rendered.imageUpdated,
    controls: true,
  });
}

/** Update shared fleet panel buttons only (no canvas renders). */
export async function syncFleetPanelControlsOnly(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!isFleetMusicPanel(settings)) return;

  await renderUnifiedFleetPanel(client, guildId, { refreshImage: false });
}

/** Idle all fleet player cards in the panel channel. */
export async function syncAllFleetPanelsIdle(client: any, guildId: string) {
  const settings = await getMusicSettings(guildId);
  if (!isFleetMusicPanel(settings)) return;

  resetFleetPanelUi(guildId);
  await renderUnifiedFleetPanel(client, guildId, { refreshImage: true });
}

/** Smart panel + VC refresh — each player card updates independently. */
export async function syncFleetPlayingUi(
  client: any,
  guildId: string,
  options?: {
    workerId?: WorkerId;
    player?: any;
    forceImage?: boolean;
    panelOnly?: boolean;
    vcOnly?: boolean;
    slotOverride?: FleetSlot;
  },
) {
  const settings = await getMusicSettings(guildId);
  if (!isFleetMusicPanel(settings)) return;

  const workerId =
    options?.workerId ??
    options?.slotOverride?.workerId ??
    (options?.player && isManagerBot() ? ('0' as WorkerId) : undefined);

  if (!workerId) return;

  const slot =
    options?.slotOverride ??
    (options?.player
      ? await resolveSlot(client, guildId, workerId, options.player)
      : await resolveSlot(client, guildId, workerId));

  if (isIdleSlot(slot)) {
    if (!options?.vcOnly) {
      await syncFleetPanelIdle(client, guildId, workerId);
    }
    return;
  }

  const forceImage = Boolean(options?.forceImage);
  const trackChanged = didFleetSlotTrackChange(guildId, workerId, slot!);

  if (!options?.vcOnly && (forceImage || trackChanged)) {
    const rendered = await renderUnifiedFleetPanel(client, guildId, {
      refreshImage: true,
      forcePanelUpdate: true,
      imageWorkerIds: [workerId],
      slotOverrides: slot ? { [workerId]: slot } : undefined,
    });
    markFleetSlotUi(guildId, workerId, slot, {
      image: rendered.imageUpdated,
      controls: true,
    });
    if (!options?.panelOnly && options?.player) {
      await syncFleetVoiceChannelCard(client, guildId, options.player, workerId, {
        refreshImage: true,
      });
      markFleetUiRefreshed({ player: options.player }, slot, { image: true, controls: true });
    }
    return;
  }

  const refreshImage = shouldRefreshFleetSlotImage(guildId, workerId, slot, forceImage);
  const refreshControls = shouldRefreshFleetControls({ guildId, workerId }, slot);

  if (!options?.vcOnly && (refreshImage || refreshControls)) {
    const rendered = await renderUnifiedFleetPanel(client, guildId, {
      refreshImage,
      imageWorkerIds: refreshImage ? [workerId] : undefined,
      slotOverrides: slot ? { [workerId]: slot } : undefined,
    });
    markFleetSlotUi(guildId, workerId, slot, {
      image: rendered.imageUpdated,
      controls: true,
    });
  }

  if (!options?.panelOnly && options?.player) {
    const vcImage = shouldRefreshFleetImage({ player: options.player }, slot, forceImage);
    const vcControls = shouldRefreshFleetControls({ player: options.player }, slot);

    if (vcImage || vcControls || trackChanged) {
      await syncFleetVoiceChannelCard(client, guildId, options.player, workerId, {
        refreshImage: vcImage || forceImage || trackChanged,
      });
      markFleetUiRefreshed({ player: options.player }, slot, {
        image: vcImage || forceImage || trackChanged,
        controls: true,
      });
    }
  }
}

/** Manager panel sync from a worker Redis event — updates that player's card only. */
export async function syncFleetPanelFromSlot(
  client: any,
  guildId: string,
  eventSlot: FleetSlot,
  options?: { forceImage?: boolean },
) {
  const settings = await getMusicSettings(guildId);
  if (!isFleetMusicPanel(settings)) return;

  const workerId = eventSlot.workerId;
  const isIdle = isIdleSlot(eventSlot);
  const trackChanged =
    didFleetSlotTrackChange(guildId, workerId, eventSlot) || Boolean(options?.forceImage);

  if (isIdle) {
    resetFleetSlotPanelUi(guildId, workerId);
    clearFleetCardCache(guildId, workerId);
    const rendered = await renderUnifiedFleetPanel(client, guildId, {
      refreshImage: true,
      forcePanelUpdate: true,
      imageWorkerIds: [workerId],
      slotOverrides: { [workerId]: eventSlot },
    });
    markFleetSlotUi(guildId, workerId, eventSlot, {
      image: rendered.imageUpdated,
      controls: true,
    });
    return;
  }

  if (trackChanged) {
    const rendered = await renderUnifiedFleetPanel(client, guildId, {
      refreshImage: true,
      forcePanelUpdate: true,
      imageWorkerIds: [eventSlot.workerId],
      slotOverrides: { [eventSlot.workerId]: eventSlot },
    });
    markFleetSlotUi(guildId, workerId, eventSlot, {
      image: rendered.imageUpdated,
      controls: true,
    });
    return;
  }

  const refreshImage = shouldRefreshFleetSlotImage(guildId, workerId, eventSlot, false);
  const refreshControls = shouldRefreshFleetControls({ guildId, workerId }, eventSlot);
  if (!refreshImage && !refreshControls) return;

  const rendered = await renderUnifiedFleetPanel(client, guildId, {
    refreshImage,
    imageWorkerIds: refreshImage ? [workerId] : undefined,
    slotOverrides: { [eventSlot.workerId]: eventSlot },
  });
  markFleetSlotUi(guildId, workerId, eventSlot, {
    image: rendered.imageUpdated,
    controls: true,
  });
}

export function resetFleetPlayingUi(guildId: string, player?: any) {
  resetFleetPanelUi(guildId);
  if (player) resetFleetVcUi(player);
}
