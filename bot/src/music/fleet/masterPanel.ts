import { getFleetState } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import { getGuildPresentPlayers, playerBotId } from '@/music/fleet/guildWorkers';
import {
  fleetSlotToControlState,
  renderFleetSlotMusicard,
} from '@/music/fleet/renderFleetCard';
import type { MusicPlayerControlState } from '@/music/playerControls';
import { cacheMusicard } from '@/music/nowPlayingCard';
import { fetchUnifiedFleetPanelMessage } from '@/music/fleet/fleetPanelFetch';
import { setFleetMusicPanel } from '@/music/db/musicDb';
import { isManagerBot } from '@/config/botRole';
import { getPlayer } from '@/music/utils';
import {
  getFleetPanelSelection,
  setFleetPanelSelection,
  clearFleetPanelSelection,
} from '@/music/fleet/panelSelection';
import {
  buildFleetPanelControlsOnlyPayload,
  buildFleetPanelEmbedPayload,
  buildFleetPanelV2Payload,
  type FleetCardAttachment,
} from '@/music/fleet/fleetPanelLayout';
import { logger } from '@/utils/logger';

const fleetPanelUsesV2 = new Map<string, boolean>();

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

function resolveSelectedWorker(
  guildId: string,
  presentWorkers: WorkerId[],
  state: FleetState,
  preferred?: WorkerId,
) {
  const selected = preferred ?? getFleetPanelSelection(guildId);
  if (selected && presentWorkers.includes(selected)) return selected;
  return pickDefaultWorkerId(state, presentWorkers);
}

async function buildSlotMap(
  client: any,
  guildId: string,
  presentWorkers: WorkerId[],
  overrides?: Partial<Record<WorkerId, FleetSlot>>,
) {
  const state = await getFleetState(guildId);
  const map = new Map<WorkerId, FleetSlot | undefined>();

  for (const workerId of presentWorkers) {
    const slot =
      resolveDisplaySlot(client, guildId, workerId, state, overrides) ??
      buildIdleFleetSlot(workerId, playerBotId(workerId));
    map.set(workerId, slot);
  }

  return { state, map };
}

async function buildFleetCards(
  client: any,
  guildId: string,
  presentWorkers: WorkerId[],
  map: Map<WorkerId, FleetSlot | undefined>,
): Promise<FleetCardAttachment[]> {
  return Promise.all(
    presentWorkers.map(async (workerId) => {
      const name = `fleet-${workerId}.png`;
      const buffer = await renderFleetSlotMusicard(client, guildId, map.get(workerId), {
        workerId,
      });
      return { workerId, name, buffer };
    }),
  );
}

function buildPanelPayload(
  cards: FleetCardAttachment[],
  selectedWorkerId: WorkerId,
  presentWorkers: WorkerId[],
  slots: FleetSlot[],
  controlState: MusicPlayerControlState,
  controllable: boolean,
  useV2: boolean,
) {
  const options = {
    cards,
    selectedWorkerId,
    presentWorkers,
    slots,
    controlState,
    controllable,
  };

  return useV2 ? buildFleetPanelV2Payload(options) : buildFleetPanelEmbedPayload(options);
}

/** Separate card images (stacked) + one shared control block at the bottom. */
export async function renderUnifiedFleetPanel(
  client: any,
  guildId: string,
  options?: {
    refreshImage?: boolean;
    selectedWorkerId?: WorkerId;
    slotOverrides?: Partial<Record<WorkerId, FleetSlot>>;
  },
) {
  const message = await fetchUnifiedFleetPanelMessage(client, guildId);
  if (!message) return false;

  const guild = client.guilds.cache.get(guildId);
  const presentWorkers = guild
    ? await getGuildPresentPlayers(guild)
    : await resolvePresentWorkers(client, guildId);

  const { state, map } = await buildSlotMap(client, guildId, presentWorkers, options?.slotOverrides);
  const selectedWorkerId = resolveSelectedWorker(
    guildId,
    presentWorkers,
    state,
    options?.selectedWorkerId,
  );
  setFleetPanelSelection(guildId, selectedWorkerId);

  const selectedSlot = map.get(selectedWorkerId);
  const controllable = isSlotControllable(selectedSlot);
  const controlState =
    selectedSlot && controllable ? fleetSlotToControlState(selectedSlot) : emptyControlState();

  const useV2 = fleetPanelUsesV2.get(guildId) ?? true;
  const refreshImage = options?.refreshImage !== false;

  if (!refreshImage) {
    const cardRefs = presentWorkers.map((workerId) => ({
      workerId,
      name: `fleet-${workerId}.png`,
      buffer: Buffer.alloc(0),
    }));
    await message.edit(
      buildFleetPanelControlsOnlyPayload({
        useV2,
        cards: cardRefs,
        selectedWorkerId,
        presentWorkers,
        slots: state.slots,
        controlState,
        controllable,
      }),
    );
    return true;
  }

  const cards = await buildFleetCards(client, guildId, presentWorkers, map);
  const payload = buildPanelPayload(
    cards,
    selectedWorkerId,
    presentWorkers,
    state.slots,
    controlState,
    controllable,
    useV2,
  );

  try {
    await message.edit(payload);
  } catch (err) {
    if (!useV2) throw err;
    logger.warn('[Music] fleet V2 panel edit failed, falling back to embeds:', err);
    fleetPanelUsesV2.set(guildId, false);
    await message.edit(
      buildFleetPanelEmbedPayload({
        cards,
        selectedWorkerId,
        presentWorkers,
        slots: state.slots,
        controlState,
        controllable,
      }),
    );
  }

  if (cards[0]) cacheMusicard(message.id, cards[0].buffer);
  return true;
}

export async function renderFleetPlayerPanel(
  client: any,
  guildId: string,
  workerId: WorkerId,
  options?: { refreshImage?: boolean; slotOverride?: FleetSlot },
) {
  const overrides = options?.slotOverride
    ? { [workerId]: options.slotOverride }
    : undefined;

  return renderUnifiedFleetPanel(client, guildId, {
    refreshImage: options?.refreshImage,
    slotOverrides: overrides,
  });
}

export async function renderAllFleetPlayerPanels(
  client: any,
  guildId: string,
  options?: {
    refreshImage?: boolean;
    slotOverrides?: Partial<Record<WorkerId, FleetSlot>>;
  },
) {
  return renderUnifiedFleetPanel(client, guildId, options);
}

export async function renderMasterPanel(
  client: any,
  guildId: string,
  preferredWorkerId?: WorkerId,
  options?: { refreshImage?: boolean; slotOverride?: FleetSlot },
) {
  const overrides = options?.slotOverride
    ? { [options.slotOverride.workerId]: options.slotOverride }
    : undefined;

  return renderUnifiedFleetPanel(client, guildId, {
    refreshImage: options?.refreshImage,
    selectedWorkerId: preferredWorkerId,
    slotOverrides: overrides,
  });
}

export async function deployMasterPanel(client: any, guildId: string, channel: any) {
  const { purgePanelChannel } = await import('@/music/panel');

  await purgePanelChannel(channel);
  clearFleetPanelSelection(guildId);
  fleetPanelUsesV2.set(guildId, true);

  const guild = channel.guild ?? client.guilds.cache.get(guildId);
  const presentWorkers = guild
    ? await getGuildPresentPlayers(guild)
    : await resolvePresentWorkers(client, guildId);

  const { state, map } = await buildSlotMap(client, guildId, presentWorkers);
  const selectedWorkerId = pickDefaultWorkerId(state, presentWorkers);
  const selectedSlot = map.get(selectedWorkerId);
  const controllable = isSlotControllable(selectedSlot);
  const controlState =
    selectedSlot && controllable ? fleetSlotToControlState(selectedSlot) : emptyControlState();

  const cards = await buildFleetCards(client, guildId, presentWorkers, map);
  const panelOptions = {
    cards,
    selectedWorkerId,
    presentWorkers,
    slots: state.slots,
    controlState,
    controllable,
  };

  let message;
  try {
    message = await channel.send(buildFleetPanelV2Payload(panelOptions));
    fleetPanelUsesV2.set(guildId, true);
  } catch (err) {
    logger.warn('[Music] fleet V2 panel deploy failed, falling back to embeds:', err);
    message = await channel.send(buildFleetPanelEmbedPayload(panelOptions));
    fleetPanelUsesV2.set(guildId, false);
  }

  if (cards[0]) cacheMusicard(message.id, cards[0].buffer);
  setFleetPanelSelection(guildId, selectedWorkerId);
  await setFleetMusicPanel(guildId, channel.id, message.id);
  return message;
}
