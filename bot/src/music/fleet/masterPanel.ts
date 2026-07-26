import { getFleetState } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import { getGuildPresentPlayers, playerBotId } from '@/music/fleet/guildWorkers';
import { renderFleetSlotMusicard, fleetSlotToControlState } from '@/music/fleet/renderFleetCard';
import type { MusicPlayerControlState } from '@/music/playerControls';
import { cacheMusicard } from '@/music/nowPlayingCard';
import { fetchUnifiedFleetPanelMessage } from '@/music/fleet/fleetPanelFetch';
import { setFleetMusicPanel } from '@/music/db/musicDb';
import { isManagerBot } from '@/config/botRole';
import { getPlayer } from '@/music/utils';
import { clearFleetPanelSelection } from '@/music/fleet/panelSelection';
import {
  clearFleetCardCache,
  getCachedFleetCardBuffer,
  setCachedFleetCardBuffer,
} from '@/music/fleet/fleetCardCache';
import {
  buildFleetPanelControlsOnlyPayload,
  buildFleetPanelPayload,
  fleetCardFileNames,
  type FleetCardAttachment,
} from '@/music/fleet/fleetPanelLayout';

export function pickDefaultWorkerId(state: FleetState, presentWorkers: WorkerId[]): WorkerId {
  const present = new Set(presentWorkers);
  const active = state.slots.find(
    (s) => present.has(s.workerId) && (s.status === 'playing' || s.status === 'paused'),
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

export function hasFleetMusicActive(slots: FleetSlot[]) {
  return slots.some(isSlotControllable);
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

function pickFleetPanelControlState(slots: FleetSlot[]): MusicPlayerControlState {
  const active = slots.find(isSlotControllable);
  return active ? fleetSlotToControlState(active) : emptyControlState();
}

function buildPanelControlOptions(slots: FleetSlot[]) {
  const controllable = hasFleetMusicActive(slots);
  return {
    controllable,
    controlState: pickFleetPanelControlState(slots),
  };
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

  if (workerId === '0' && isManagerBot()) {
    const player = getPlayer(client, guildId);
    if (player && (player.playing || player.paused) && player.current) {
      return buildFleetSlotFromPlayer('0', guildId, client, player);
    }
    // Live player not active — don't keep a finished track on the setup panel.
    if (!player || (!(player.playing || player.paused) && (player.queue?.length ?? 0) === 0)) {
      if (
        cached &&
        (cached.status === 'playing' || cached.status === 'paused' || cached.trackTitle)
      ) {
        return buildIdleFleetSlot('0', playerBotId('0'));
      }
    }
  }

  if (cached && (cached.status === 'idle' || !cached.trackTitle)) {
    return cached;
  }

  return cached;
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
  options?: { rerenderWorkerIds?: WorkerId[] },
) {
  const rerenderAll = !options?.rerenderWorkerIds?.length;
  const rerenderSet = rerenderAll ? null : new Set(options!.rerenderWorkerIds);

  const cards: FleetCardAttachment[] = [];

  for (const workerId of presentWorkers) {
    const slot = map.get(workerId);
    const name = `fleet-${workerId}.png`;
    const mustRender = rerenderAll || rerenderSet!.has(workerId);

    let buffer = mustRender ? null : getCachedFleetCardBuffer(guildId, workerId, slot);
    if (!buffer) {
      buffer = await renderFleetSlotMusicard(client, guildId, slot, { workerId });
      setCachedFleetCardBuffer(guildId, workerId, slot, buffer);
    }

    cards.push({ workerId, name, buffer });
  }

  return cards;
}

const panelRenderLocks = new Map<string, Promise<FleetPanelRenderResult>>();
const lastPanelImageEditAt = new Map<string, number>();
const PANEL_IMAGE_MIN_MS = 2_000;

export type FleetPanelRenderResult = { ok: boolean; imageUpdated: boolean };

/** Separate musicard gallery (stacked) + one shared control block at the bottom. */
export async function renderUnifiedFleetPanel(
  client: any,
  guildId: string,
  options?: {
    refreshImage?: boolean;
    forcePanelUpdate?: boolean;
    imageWorkerIds?: WorkerId[];
    selectedWorkerId?: WorkerId;
    slotOverrides?: Partial<Record<WorkerId, FleetSlot>>;
  },
): Promise<FleetPanelRenderResult> {
  const prev = panelRenderLocks.get(guildId);
  const run = async () => {
    if (prev) await prev.catch(() => ({ ok: false, imageUpdated: false }));
    return renderUnifiedFleetPanelInner(client, guildId, options);
  };

  const promise = run();
  panelRenderLocks.set(guildId, promise);
  try {
    return await promise;
  } finally {
    if (panelRenderLocks.get(guildId) === promise) {
      panelRenderLocks.delete(guildId);
    }
  }
}

async function renderUnifiedFleetPanelInner(
  client: any,
  guildId: string,
  options?: {
    refreshImage?: boolean;
    forcePanelUpdate?: boolean;
    imageWorkerIds?: WorkerId[];
    selectedWorkerId?: WorkerId;
    slotOverrides?: Partial<Record<WorkerId, FleetSlot>>;
  },
): Promise<FleetPanelRenderResult> {
  const message = await fetchUnifiedFleetPanelMessage(client, guildId);
  if (!message) return { ok: false, imageUpdated: false };

  const guild = client.guilds.cache.get(guildId);
  const presentWorkers = guild
    ? await getGuildPresentPlayers(guild)
    : await resolvePresentWorkers(client, guildId);

  const { state, map } = await buildSlotMap(
    client,
    guildId,
    presentWorkers,
    options?.slotOverrides,
  );
  const displaySlots = presentWorkers
    .map((id) => map.get(id))
    .filter((slot): slot is FleetSlot => Boolean(slot));
  const controlOptions = buildPanelControlOptions(displaySlots);
  const requestedImage = options?.refreshImage !== false;
  let refreshImage = requestedImage;

  const now = Date.now();
  const lastImageEdit = lastPanelImageEditAt.get(guildId) ?? 0;
  if (refreshImage && !options?.forcePanelUpdate && now - lastImageEdit < PANEL_IMAGE_MIN_MS) {
    // Wanted a new progress image but rate-limited — skip edit so callers don't mark image fresh.
    if (requestedImage) return { ok: true, imageUpdated: false };
    refreshImage = false;
  }

  if (!refreshImage) {
    await message.edit(
      buildFleetPanelControlsOnlyPayload({
        ...controlOptions,
        fileNames: fleetCardFileNames(presentWorkers),
      }),
    );
    return { ok: true, imageUpdated: false };
  }

  const cards = await buildFleetCards(client, guildId, presentWorkers, map, {
    rerenderWorkerIds: options?.imageWorkerIds,
  });
  await message.edit(buildFleetPanelPayload({ cards, ...controlOptions }));
  lastPanelImageEditAt.set(guildId, Date.now());

  if (cards[0]) cacheMusicard(message.id, cards[0].buffer);
  return { ok: true, imageUpdated: true };
}

export async function renderFleetPlayerPanel(
  client: any,
  guildId: string,
  workerId: WorkerId,
  options?: { refreshImage?: boolean; slotOverride?: FleetSlot },
) {
  const overrides = options?.slotOverride ? { [workerId]: options.slotOverride } : undefined;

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
  const { purgePanelChannel, deleteStalePanelMessages } = await import('@/music/panel');

  // Wipe previous standard/fleet cards so a redesign never leaves orphans.
  if (typeof deleteStalePanelMessages === 'function') {
    await deleteStalePanelMessages(client, guildId, channel.id).catch(() => null);
  }
  await purgePanelChannel(channel);
  clearFleetPanelSelection(guildId);
  clearFleetCardCache(guildId);

  const guild = channel.guild ?? client.guilds.cache.get(guildId);
  const presentWorkers = guild
    ? await getGuildPresentPlayers(guild)
    : await resolvePresentWorkers(client, guildId);

  const { map } = await buildSlotMap(client, guildId, presentWorkers);
  const displaySlots = presentWorkers
    .map((id) => map.get(id))
    .filter((slot): slot is FleetSlot => Boolean(slot));
  const cards = await buildFleetCards(client, guildId, presentWorkers, map);

  const message = await channel.send(
    buildFleetPanelPayload({ cards, ...buildPanelControlOptions(displaySlots) }),
  );

  if (cards[0]) cacheMusicard(message.id, cards[0].buffer);
  await setFleetMusicPanel(guildId, channel.id, message.id);
  return message;
}
