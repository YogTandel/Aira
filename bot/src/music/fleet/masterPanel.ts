import { getFleetState } from '@/music/fleet/state';
import { buildFleetSlotFromPlayer, buildIdleFleetSlot } from '@/music/fleet/workerState';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import {
  buildFleetControlRows,
  buildFleetFeaturesRow,
} from '@/music/fleet/buildFleetControls';
import { getGuildPresentPlayers, playerBotId } from '@/music/fleet/guildWorkers';
import {
  fleetSlotToControlState,
  renderFleetSlotMusicard,
} from '@/music/fleet/renderFleetCard';
import type { MusicPlayerControlState } from '@/music/playerControls';
import { cacheMusicard } from '@/music/nowPlayingCard';
import { fetchFleetPanelMessage } from '@/music/fleet/fleetPanelFetch';
import { setFleetMusicPanels } from '@/music/db/musicDb';
import { isManagerBot } from '@/config/botRole';
import { getPlayer } from '@/music/utils';
import type { ActionRowBuilder, ButtonBuilder, StringSelectMenuBuilder } from 'discord.js';

function buildFleetPlayerPanelComponents(
  workerId: WorkerId,
  controlState: MusicPlayerControlState,
  controllable: boolean,
) {
  const rows: (
    | ActionRowBuilder<StringSelectMenuBuilder>
    | ActionRowBuilder<ButtonBuilder>
  )[] = [];

  rows.push(buildFleetFeaturesRow(workerId, controllable));
  rows.push(
    ...buildFleetControlRows(
      workerId,
      controlState,
      !controllable,
    ),
  );

  return rows;
}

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
  slotOverride?: FleetSlot,
): FleetSlot | undefined {
  if (slotOverride && slotOverride.workerId === workerId) return slotOverride;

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

/** Update a single fleet player card in the panel channel. */
export async function renderFleetPlayerPanel(
  client: any,
  guildId: string,
  workerId: WorkerId,
  options?: { refreshImage?: boolean; slotOverride?: FleetSlot },
) {
  const message = await fetchFleetPanelMessage(client, guildId, workerId);
  if (!message) return false;

  const state = await getFleetState(guildId);
  const slot = resolveDisplaySlot(client, guildId, workerId, state, options?.slotOverride);
  const controllable = isSlotControllable(slot);
  const controlState = slot && controllable ? fleetSlotToControlState(slot) : emptyControlState();
  const components = buildFleetPlayerPanelComponents(workerId, controlState, controllable);
  const refreshImage = options?.refreshImage !== false;

  if (!refreshImage) {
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

/** @deprecated use renderFleetPlayerPanel — kept for callers that pass preferredWorkerId */
export async function renderMasterPanel(
  client: any,
  guildId: string,
  preferredWorkerId?: WorkerId,
  options?: { refreshImage?: boolean; slotOverride?: FleetSlot },
) {
  const workerId = options?.slotOverride?.workerId ?? preferredWorkerId ?? '0';
  return renderFleetPlayerPanel(client, guildId, workerId, options);
}

async function buildInitialFleetPlayerPayload(
  client: any,
  guildId: string,
  workerId: WorkerId,
  state: FleetState,
) {
  const slot =
    state.slots.find((s) => s.workerId === workerId) ??
    buildIdleFleetSlot(workerId, playerBotId(workerId));
  const controllable = isSlotControllable(slot);
  const controlState = controllable ? fleetSlotToControlState(slot) : emptyControlState();
  const musicard = await renderFleetSlotMusicard(client, guildId, slot, { workerId });

  return {
    payload: {
      content: null,
      embeds: [],
      files: [{ attachment: musicard, name: `fleet-${workerId}.png` }],
      components: buildFleetPlayerPanelComponents(workerId, controlState, controllable),
    },
    musicard,
  };
}

export async function deployMasterPanel(client: any, guildId: string, channel: any) {
  const { purgePanelChannel } = await import('@/music/panel');
  const { clearFleetPanelSelection } = await import('@/music/fleet/panelSelection');

  await purgePanelChannel(channel);
  clearFleetPanelSelection(guildId);

  const guild = channel.guild ?? client.guilds.cache.get(guildId);
  const presentWorkers = guild ? await getGuildPresentPlayers(guild) : await resolvePresentWorkers(client, guildId);
  const state = await getFleetState(guildId);
  const messageIds: Partial<Record<WorkerId, string>> = {};

  for (const workerId of presentWorkers) {
    const { payload, musicard } = await buildInitialFleetPlayerPayload(client, guildId, workerId, state);
    const message = await channel.send(payload);
    cacheMusicard(message.id, musicard);
    messageIds[workerId] = message.id;
  }

  await setFleetMusicPanels(guildId, channel.id, messageIds);
  return messageIds;
}
