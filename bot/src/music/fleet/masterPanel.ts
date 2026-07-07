import { getFleetState } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import { getGuildPresentPlayers, playerBotId } from '@/music/fleet/guildWorkers';
import { renderFleetSlotMusicard } from '@/music/fleet/renderFleetCard';
import { cacheMusicard } from '@/music/nowPlayingCard';
import { fetchUnifiedFleetPanelMessage } from '@/music/fleet/fleetPanelFetch';
import { setFleetMusicPanel } from '@/music/db/musicDb';
import { isManagerBot } from '@/config/botRole';
import { getPlayer } from '@/music/utils';
import { clearFleetPanelSelection } from '@/music/fleet/panelSelection';
import {
  buildFleetPanelControlsOnlyPayload,
  buildFleetPanelPayload,
  type FleetCardAttachment,
} from '@/music/fleet/fleetPanelLayout';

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

/** Separate card embeds (stacked) + one shared control block at the bottom. */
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
  const refreshImage = options?.refreshImage !== false;

  if (!refreshImage) {
    await message.edit(buildFleetPanelControlsOnlyPayload({ slots: state.slots }));
    return true;
  }

  const cards = await buildFleetCards(client, guildId, presentWorkers, map);
  await message.edit(buildFleetPanelPayload({ cards }));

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

  const guild = channel.guild ?? client.guilds.cache.get(guildId);
  const presentWorkers = guild
    ? await getGuildPresentPlayers(guild)
    : await resolvePresentWorkers(client, guildId);

  const { map } = await buildSlotMap(client, guildId, presentWorkers);
  const cards = await buildFleetCards(client, guildId, presentWorkers, map);

  const message = await channel.send(buildFleetPanelPayload({ cards }));

  if (cards[0]) cacheMusicard(message.id, cards[0].buffer);
  await setFleetMusicPanel(guildId, channel.id, message.id);
  return message;
}
