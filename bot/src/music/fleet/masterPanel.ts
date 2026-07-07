import { getFleetState } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import { FLEET_PLAYER_IDS } from '@/music/fleet/types';
import { buildFleetPlayerPanelComponents } from '@/music/fleet/buildFleetControls';
import { getGuildPresentPlayers, playerBotId } from '@/music/fleet/guildWorkers';
import {
  fleetSlotToControlState,
  renderFleetSlotMusicard,
} from '@/music/fleet/renderFleetCard';
import type { MusicPlayerControlState } from '@/music/playerControls';
import { cacheMusicard } from '@/music/nowPlayingCard';
import { fetchFleetPlayerPanelMessage } from '@/music/fleet/fleetPanelFetch';
import { getFleetPanelMessageId, getMusicSettings, setFleetMusicPanels } from '@/music/db/musicDb';
import { isManagerBot } from '@/config/botRole';
import { getPlayer } from '@/music/utils';
import { clearFleetPanelSelection } from '@/music/fleet/panelSelection';

export function pickDefaultWorkerId(state: FleetState, presentWorkers: WorkerId[]): WorkerId {
  const present = new Set(presentWorkers);
  const active = state.slots.find(
    (s) =>
      present.has(s.workerId) && (s.status === 'playing' || s.status === 'paused'),
  );
  if (active) return active.workerId;
  return presentWorkers[0] ?? '0';
}

export function isSlotControllable(slot: FleetSlot | null | undefined) {
  return Boolean(
    slot?.trackTitle &&
      slot.voiceChannelId &&
      (slot.status === 'playing' || slot.status === 'paused'),
  );
}

async function resolvePresentWorkers(client: any, guildId: string) {
  const guild = client.guilds.cache.get(guildId);
  if (!guild) return [] as WorkerId[];
  return getGuildPresentPlayers(guild);
}

function resolveDisplaySlot(
  client: any,
  guildId: string,
  workerId: WorkerId,
  state: FleetState,
  overrides?: Partial<Record<WorkerId, FleetSlot>>,
): FleetSlot | undefined {
  if (overrides?.[workerId]) return overrides[workerId];

  const cached = state.slots.find((s) => s.workerId === workerId);
  if (cached && (cached.status === 'idle' || !cached.trackTitle)) {
    return cached;
  }

  if (workerId === '0' && isManagerBot()) {
    const player = getPlayer(client, guildId);
    if (player && (player.playing || player.paused)) {
      return buildFleetSlotFromPlayer('0', guildId, client, player);
    }
  }

  return cached;
}

function emptyControlState(): MusicPlayerControlState {
  return {
    paused: false,
    volume: 100,
    loop: 'none',
    isAutoplay: false,
    activeFilter: null,
  };
}

async function buildSlotForWorker(
  client: any,
  guildId: string,
  workerId: WorkerId,
  overrides?: Partial<Record<WorkerId, FleetSlot>>,
) {
  const state = await getFleetState(guildId);
  return (
    resolveDisplaySlot(client, guildId, workerId, state, overrides) ??
    buildIdleFleetSlot(workerId, playerBotId(workerId))
  );
}

function panelWorkerOrder(presentWorkers: WorkerId[], storedIds: WorkerId[]) {
  const ordered = FLEET_PLAYER_IDS.filter(
    (id) => presentWorkers.includes(id) || storedIds.includes(id),
  );
  return ordered.length ? ordered : presentWorkers;
}

async function editFleetPlayerMessage(
  message: any,
  client: any,
  guildId: string,
  workerId: WorkerId,
  options?: {
    refreshImage?: boolean;
    slotOverride?: FleetSlot;
  },
) {
  const slot = await buildSlotForWorker(
    client,
    guildId,
    workerId,
    options?.slotOverride ? { [workerId]: options.slotOverride } : undefined,
  );
  const controllable = isSlotControllable(slot);
  const controlState =
    slot && controllable ? fleetSlotToControlState(slot) : emptyControlState();
  const components = buildFleetPlayerPanelComponents(workerId, controlState, controllable);

  if (options?.refreshImage === false) {
    await message.edit({ components });
    return true;
  }

  const musicard = await renderFleetSlotMusicard(client, guildId, slot, { workerId });
  await message.edit({
    content: null,
    embeds: [],
    files: [{ attachment: musicard, name: `fleet-${workerId}.png` }],
    components,
  });
  cacheMusicard(message.id, musicard);
  return true;
}

/** Update one player's stacked card + controls. */
export async function renderFleetPlayerPanel(
  client: any,
  guildId: string,
  workerId: WorkerId,
  options?: { refreshImage?: boolean; slotOverride?: FleetSlot },
) {
  const message = await fetchFleetPlayerPanelMessage(client, guildId, workerId);
  if (!message) return false;

  return editFleetPlayerMessage(message, client, guildId, workerId, options);
}

/** Update every deployed fleet player message. */
export async function renderAllFleetPlayerPanels(
  client: any,
  guildId: string,
  options?: {
    refreshImage?: boolean;
    slotOverrides?: Partial<Record<WorkerId, FleetSlot>>;
  },
) {
  const settings = await getMusicSettings(guildId);
  const storedIds = FLEET_PLAYER_IDS.filter((id) => getFleetPanelMessageId(settings, id));
  if (!storedIds.length) return false;

  let updated = false;
  for (const workerId of storedIds) {
    const ok = await renderFleetPlayerPanel(client, guildId, workerId, {
      refreshImage: options?.refreshImage,
      slotOverride: options?.slotOverrides?.[workerId],
    });
    if (ok) updated = true;
  }

  return updated;
}

/** @deprecated use renderFleetPlayerPanel or renderAllFleetPlayerPanels */
export async function renderUnifiedFleetPanel(
  client: any,
  guildId: string,
  options?: {
    refreshImage?: boolean;
    selectedWorkerId?: WorkerId;
    slotOverrides?: Partial<Record<WorkerId, FleetSlot>>;
  },
) {
  const settings = await getMusicSettings(guildId);
  const hasPerPlayerPanels = FLEET_PLAYER_IDS.some((id) => getFleetPanelMessageId(settings, id));

  if (hasPerPlayerPanels) {
    if (options?.slotOverrides) {
      const entries = Object.entries(options.slotOverrides) as [WorkerId, FleetSlot][];
      let updated = false;
      for (const [workerId, slot] of entries) {
        const ok = await renderFleetPlayerPanel(client, guildId, workerId, {
          refreshImage: options.refreshImage,
          slotOverride: slot,
        });
        if (ok) updated = true;
      }
      return updated;
    }

    return renderAllFleetPlayerPanels(client, guildId, {
      refreshImage: options?.refreshImage,
      slotOverrides: options?.slotOverrides,
    });
  }

  return false;
}

export async function renderMasterPanel(
  client: any,
  guildId: string,
  preferredWorkerId?: WorkerId,
  options?: { refreshImage?: boolean; slotOverride?: FleetSlot },
) {
  if (preferredWorkerId) {
    return renderFleetPlayerPanel(client, guildId, preferredWorkerId, {
      refreshImage: options?.refreshImage,
      slotOverride: options?.slotOverride,
    });
  }

  return renderAllFleetPlayerPanels(client, guildId, {
    refreshImage: options?.refreshImage,
    slotOverrides: options?.slotOverride
      ? { [options.slotOverride.workerId]: options.slotOverride }
      : undefined,
  });
}

export async function deployMasterPanel(client: any, guildId: string, channel: any) {
  const { purgePanelChannel } = await import('@/music/panel');

  await purgePanelChannel(channel);
  clearFleetPanelSelection(guildId);

  const guild = channel.guild ?? client.guilds.cache.get(guildId);
  const presentWorkers = guild
    ? await getGuildPresentPlayers(guild)
    : await resolvePresentWorkers(client, guildId);

  const messageIds: Partial<Record<WorkerId, string>> = {};

  for (const workerId of panelWorkerOrder(presentWorkers, [])) {
    const slot = await buildSlotForWorker(client, guildId, workerId);
    const controllable = isSlotControllable(slot);
    const controlState =
      slot && controllable ? fleetSlotToControlState(slot) : emptyControlState();
    const musicard = await renderFleetSlotMusicard(client, guildId, slot, { workerId });

    const message = await channel.send({
      content: null,
      embeds: [],
      files: [{ attachment: musicard, name: `fleet-${workerId}.png` }],
      components: buildFleetPlayerPanelComponents(workerId, controlState, controllable),
    });

    cacheMusicard(message.id, musicard);
    messageIds[workerId] = message.id;
  }

  await setFleetMusicPanels(guildId, channel.id, messageIds);
  return messageIds;
}
