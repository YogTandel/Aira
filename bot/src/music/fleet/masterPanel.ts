import { getFleetState } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import { buildFleetPanelComponents } from '@/music/fleet/buildFleetControls';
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

async function buildFleetCardFiles(
  client: any,
  guildId: string,
  presentWorkers: WorkerId[],
  map: Map<WorkerId, FleetSlot | undefined>,
) {
  return Promise.all(
    presentWorkers.map(async (workerId) => {
      const buffer = await renderFleetSlotMusicard(client, guildId, map.get(workerId), {
        workerId,
      });
      return { attachment: buffer, name: `fleet-${workerId}.png` };
    }),
  );
}

/** Separate player card images + one shared control block at the bottom. */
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
  const components = buildFleetPanelComponents(
    selectedWorkerId,
    presentWorkers,
    state.slots,
    controlState,
    controllable,
  );

  const refreshImage = options?.refreshImage !== false;

  if (!refreshImage) {
    await message.edit({ components });
    return true;
  }

  const files = await buildFleetCardFiles(client, guildId, presentWorkers, map);
  await message.edit({
    content: null,
    embeds: [],
    files,
    components,
  });
  if (files[0]) cacheMusicard(message.id, files[0].attachment as Buffer);
  return true;
}

/** Update panel when one player's slot changed (re-renders full stack). */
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

  const files = await buildFleetCardFiles(client, guildId, presentWorkers, map);

  const message = await channel.send({
    content: null,
    embeds: [],
    files,
    components: buildFleetPanelComponents(
      selectedWorkerId,
      presentWorkers,
      state.slots,
      controlState,
      controllable,
    ),
  });

  if (files[0]) cacheMusicard(message.id, files[0].attachment as Buffer);
  setFleetPanelSelection(guildId, selectedWorkerId);
  await setFleetMusicPanel(guildId, channel.id, message.id);
  return message;
}
