import { fetchPanelMessage, renderIdlePanelCard } from '@/music/panel';
import { getFleetState } from '@/music/fleet/state';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import {
  buildFleetControlRows,
  buildFleetSlotSelectRow,
  buildFleetFeaturesRow,
} from '@/music/fleet/buildFleetControls';
import { getGuildPresentPlayers, getGuildPresentPlayersSync, playerLabel } from '@/music/fleet/guildWorkers';
import {
  fleetSlotToControlState,
  renderFleetSlotMusicard,
} from '@/music/fleet/renderFleetCard';
import type { MusicPlayerControlState } from '@/music/playerControls';
import { cacheMusicard } from '@/music/nowPlayingCard';
import {
  getFleetPanelSelection,
  setFleetPanelSelection,
} from '@/music/fleet/panelSelection';
import type { ActionRowBuilder, ButtonBuilder, StringSelectMenuBuilder } from 'discord.js';

function buildFleetPanelComponents(
  workerId: WorkerId,
  presentWorkers: WorkerId[],
  slots: FleetSlot[],
  controlState: MusicPlayerControlState,
  controllable: boolean,
) {
  const rows: (
    | ActionRowBuilder<StringSelectMenuBuilder>
    | ActionRowBuilder<ButtonBuilder>
  )[] = [];

  const slotSelect = buildFleetSlotSelectRow(workerId, presentWorkers, slots);
  if (slotSelect) rows.push(slotSelect);

  rows.push(buildFleetFeaturesRow(workerId, controllable && presentWorkers.length > 0));
  rows.push(
    ...buildFleetControlRows(
      workerId,
      controlState,
      !controllable || presentWorkers.length === 0,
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

function resolvePanelWorkerId(
  state: FleetState,
  presentWorkers: WorkerId[],
  preferredWorkerId?: WorkerId,
) {
  if (preferredWorkerId && presentWorkers.includes(preferredWorkerId)) {
    return preferredWorkerId;
  }
  return pickDefaultWorkerId(state, presentWorkers);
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

export async function renderMasterPanel(client: any, guildId: string, preferredWorkerId?: WorkerId) {
  const message = await fetchPanelMessage(client, guildId);
  if (!message) return false;

  const guild = client.guilds.cache.get(guildId);
  const presentWorkers = guild
    ? getGuildPresentPlayersSync(guild)
    : await resolvePresentWorkers(client, guildId);

  const state = await getFleetState(guildId);
  const workerId = resolvePanelWorkerId(
    state,
    presentWorkers,
    preferredWorkerId ?? getFleetPanelSelection(guildId),
  );
  setFleetPanelSelection(guildId, workerId);
  const slot = state.slots.find((s) => s.workerId === workerId);
  const controllable = isSlotControllable(slot);
  const emptyState: MusicPlayerControlState = {
    paused: false,
    volume: 100,
    loop: 'none',
    isAutoplay: false,
    activeFilter: null,
  };
  const controlState = slot && controllable ? fleetSlotToControlState(slot) : emptyState;
  const musicard = await renderFleetSlotMusicard(client, guildId, slot, {
    multiplePlayers: presentWorkers.length >= 2,
  });

  await message.edit({
    content: null,
    embeds: [],
    files: [{ attachment: musicard, name: 'nowplaying.png' }],
    components: buildFleetPanelComponents(
      workerId,
      presentWorkers,
      state.slots,
      controlState,
      controllable,
    ),
  });

  cacheMusicard(message.id, musicard);
  return true;
}

export async function deployMasterPanel(client: any, guildId: string, channel: any) {
  const { purgePanelChannel } = await import('@/music/panel');
  const { setMusicPanel } = await import('@/music/db/musicDb');

  await purgePanelChannel(channel);

  const guild = channel.guild ?? client.guilds.cache.get(guildId);
  const presentWorkers = guild ? await getGuildPresentPlayers(guild) : [];

  const state = await getFleetState(guildId);
  const workerId = pickDefaultWorkerId(state, presentWorkers);
  const slot = state.slots.find((s) => s.workerId === workerId);
  const controllable = isSlotControllable(slot);
  const controlState =
    slot && controllable
      ? fleetSlotToControlState(slot)
      : {
          paused: false,
          volume: 100,
          loop: 'none' as const,
          isAutoplay: false,
          activeFilter: null,
        };
  const musicard = await renderFleetSlotMusicard(client, guildId, slot, {
    multiplePlayers: presentWorkers.length >= 2,
  });

  const message = await channel.send({
    content: null,
    embeds: [],
    files: [{ attachment: musicard, name: 'nowplaying.png' }],
    components: buildFleetPanelComponents(
      workerId,
      presentWorkers,
      state.slots,
      controlState,
      controllable,
    ),
  });

  cacheMusicard(message.id, musicard);
  await setMusicPanel(guildId, channel.id, message.id, 'fleet');
  return message;
}

export async function syncMasterPanelIdle(client: any, guildId: string) {
  return renderMasterPanel(client, guildId);
}
