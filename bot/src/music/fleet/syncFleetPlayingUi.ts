import { getMusicSettings, isFleetMusicPanel } from '@/music/db/musicDb';
import { syncFleetVoiceChannelCard } from '@/music/fleet/fleetVcCard';
import {
  didFleetSlotTrackChange,
  didFleetTrackChange,
  markFleetSlotUi,
  markFleetUiRefreshed,
  resetFleetPanelUi,
  resetFleetVcUi,
  shouldRefreshFleetControls,
  shouldRefreshFleetImage,
  shouldRefreshFleetSlotImage,
} from '@/music/fleet/fleetUiSync';
import { renderMasterPanel, pickDefaultWorkerId } from '@/music/fleet/masterPanel';
import { getFleetPanelSelection } from '@/music/fleet/panelSelection';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { getFleetState } from '@/music/fleet/state';
import { getGuildPresentPlayersSync } from '@/music/fleet/guildWorkers';
import { getPlayer } from '@/music/utils';
import { isManagerBot } from '@/config/botRole';

function isIdleSlot(slot: FleetSlot | undefined) {
  return !slot?.trackTitle || slot.status === 'idle';
}

async function resolveViewingWorker(client: any, guildId: string) {
  const guild = client.guilds.cache.get(guildId);
  const presentWorkers = guild ? getGuildPresentPlayersSync(guild) : [];
  const state = await getFleetState(guildId);
  const selected = getFleetPanelSelection(guildId);
  if (selected && presentWorkers.includes(selected)) return selected;
  return pickDefaultWorkerId(state, presentWorkers);
}

async function resolveSlot(
  client: any,
  guildId: string,
  workerId: WorkerId,
  player?: any,
): Promise<FleetSlot | undefined> {
  if (player && (player.playing || player.paused)) {
    return buildFleetSlotFromPlayer(workerId, guildId, client, player);
  }

  if (workerId === '0' && isManagerBot()) {
    const localPlayer = getPlayer(client, guildId);
    if (localPlayer && (localPlayer.playing || localPlayer.paused)) {
      return buildFleetSlotFromPlayer('0', guildId, client, localPlayer);
    }
  }

  const state = await getFleetState(guildId);
  return state.slots.find((slot) => slot.workerId === workerId);
}

/** Instant idle panel — no waiting for Redis or stale live player. */
export async function syncFleetPanelIdle(
  client: any,
  guildId: string,
  workerId: WorkerId = '0',
) {
  const settings = await getMusicSettings(guildId);
  if (!isFleetMusicPanel(settings)) return;

  resetFleetPanelUi(guildId);
  const idleSlot = buildIdleFleetSlot(workerId, client.user?.id ?? '');

  await renderMasterPanel(client, guildId, workerId, {
    refreshImage: true,
    slotOverride: idleSlot,
  });
  markFleetSlotUi(guildId, workerId, idleSlot, { image: true, controls: true });
}

/** Smart panel + VC refresh — instant on track/idle change; image every 10s for progress only. */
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

  const viewingWorker = await resolveViewingWorker(client, guildId);
  const workerId =
    options?.workerId ??
    options?.slotOverride?.workerId ??
    (options?.player && isManagerBot() ? ('0' as WorkerId) : undefined) ??
    viewingWorker;

  const slot =
    options?.slotOverride ??
    (options?.player
      ? await resolveSlot(client, guildId, workerId, options.player)
      : await resolveSlot(client, guildId, workerId));

  if (isIdleSlot(slot)) {
    if (!options?.vcOnly && workerId === viewingWorker) {
      await syncFleetPanelIdle(client, guildId, workerId);
    }
    return;
  }

  const forceImage = Boolean(options?.forceImage);
  const trackChanged = didFleetSlotTrackChange(guildId, workerId, slot!);

  if (!options?.vcOnly && workerId === viewingWorker && (forceImage || trackChanged)) {
    await renderMasterPanel(client, guildId, viewingWorker, {
      refreshImage: true,
      slotOverride: slot,
    });
    markFleetSlotUi(guildId, workerId, slot, { image: true, controls: true });
    if (!options?.panelOnly && options?.player) {
      await syncFleetVoiceChannelCard(client, guildId, options.player, workerId, {
        refreshImage: true,
      });
      markFleetUiRefreshed({ player: options.player }, slot, { image: true, controls: true });
    }
    return;
  }

  const refreshImage =
    workerId === viewingWorker &&
    shouldRefreshFleetSlotImage(guildId, workerId, slot, forceImage);
  const refreshControls = shouldRefreshFleetControls({ guildId, workerId }, slot);

  if (!options?.vcOnly && workerId === viewingWorker && (refreshImage || refreshControls)) {
    await renderMasterPanel(client, guildId, viewingWorker, {
      refreshImage,
      slotOverride: slot,
    });
    markFleetSlotUi(guildId, workerId, slot, { image: refreshImage, controls: true });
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

/** Manager panel sync from a worker Redis event — respects selected player in dropdown. */
export async function syncFleetPanelFromSlot(
  client: any,
  guildId: string,
  eventSlot: FleetSlot,
  options?: { forceImage?: boolean },
) {
  const settings = await getMusicSettings(guildId);
  if (!isFleetMusicPanel(settings)) return;

  const viewingWorker = await resolveViewingWorker(client, guildId);
  const viewing = viewingWorker === eventSlot.workerId;
  const isIdle = isIdleSlot(eventSlot);
  const trackChanged =
    didFleetSlotTrackChange(guildId, eventSlot.workerId, eventSlot) || Boolean(options?.forceImage);

  if (isIdle && viewing) {
    resetFleetPanelUi(guildId);
    await renderMasterPanel(client, guildId, viewingWorker, {
      refreshImage: true,
      slotOverride: eventSlot,
    });
    markFleetSlotUi(guildId, eventSlot.workerId, eventSlot, { image: true, controls: true });
    return;
  }

  if (!viewing) {
    if (trackChanged || isIdle) {
      markFleetSlotUi(guildId, eventSlot.workerId, eventSlot, { image: false, controls: true });
      await renderMasterPanel(client, guildId, viewingWorker, { refreshImage: false });
    }
    return;
  }

  if (trackChanged) {
    await renderMasterPanel(client, guildId, viewingWorker, {
      refreshImage: true,
      slotOverride: eventSlot,
    });
    markFleetSlotUi(guildId, eventSlot.workerId, eventSlot, { image: true, controls: true });
    return;
  }

  const refreshImage = shouldRefreshFleetSlotImage(guildId, eventSlot.workerId, eventSlot, false);
  const refreshControls = shouldRefreshFleetControls(
    { guildId, workerId: eventSlot.workerId },
    eventSlot,
  );
  if (!refreshImage && !refreshControls) return;

  await renderMasterPanel(client, guildId, viewingWorker, {
    refreshImage,
    slotOverride: eventSlot,
  });
  markFleetSlotUi(guildId, eventSlot.workerId, eventSlot, { image: refreshImage, controls: true });
}

export function resetFleetPlayingUi(guildId: string, player?: any) {
  resetFleetPanelUi(guildId);
  if (player) resetFleetVcUi(player);
}
