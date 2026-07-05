import { EmbedBuilder } from 'discord.js';

import { fetchPanelMessage } from '@/music/panel';
import { getFleetState } from '@/music/fleet/state';
import type { FleetSlot, FleetState, WorkerId } from '@/music/fleet/types';
import {
  buildFleetControlRows,
  buildFleetSlotSelectRow,
  buildFleetFeaturesRow,
} from '@/music/fleet/buildFleetControls';
import { getPlayerControlState, type MusicPlayerControlState } from '@/music/playerControls';

const SLOT_LABELS: Record<WorkerId, string> = {
  '1': 'Player 1',
  '2': 'Player 2',
  '3': 'Player 3',
};

function slotStatusLine(slot: FleetSlot) {
  if (slot.status === 'idle' || !slot.voiceChannelId) {
    return '⚪ **Ready** — waiting for a request';
  }

  const live = slot.status === 'playing' ? '🔴 **LIVE**' : '⏸️ **Paused**';
  const channel = slot.voiceChannelName ? `#${slot.voiceChannelName}` : 'Voice channel';
  const track =
    slot.trackTitle && slot.trackAuthor
      ? `\n🎵 **${slot.trackTitle}** — ${slot.trackAuthor}`
      : slot.trackTitle
        ? `\n🎵 **${slot.trackTitle}**`
        : '';

  const progress =
    slot.durationMs > 0
      ? `\n⏱ ${formatMs(slot.positionMs)} / ${formatMs(slot.durationMs)}`
      : '';

  return `${live} in **${channel}**${track}${progress}`;
}

function formatMs(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function buildFleetEmbed(state: FleetState) {
  const embed = new EmbedBuilder()
    .setTitle('Aira Music Fleet')
    .setDescription('One request → one player assigned. Send a song in this channel or use `/play`.')
    .setColor(0x9b59b6);

  for (const slot of state.slots) {
    embed.addFields({
      name: `${SLOT_LABELS[slot.workerId]}`,
      value: slotStatusLine(slot).slice(0, 1024),
      inline: false,
    });
  }

  return embed;
}

function slotToControlState(slot: FleetSlot): MusicPlayerControlState {
  return {
    paused: slot.paused,
    volume: slot.volume,
    loop: (slot.loop as MusicPlayerControlState['loop']) ?? 'none',
    isAutoplay: false,
    activeFilter: null,
  };
}

export function pickDefaultWorkerId(state: FleetState): WorkerId {
  const active = state.slots.find((s) => s.status === 'playing' || s.status === 'paused');
  return active?.workerId ?? '1';
}

export function isSlotControllable(slot: FleetSlot | null | undefined) {
  return Boolean(slot && slot.status !== 'idle' && slot.voiceChannelId);
}

export async function renderMasterPanel(client: any, guildId: string, preferredWorkerId?: WorkerId) {
  const message = await fetchPanelMessage(client, guildId);
  if (!message) return false;

  const state = await getFleetState(guildId);
  const workerId = preferredWorkerId ?? pickDefaultWorkerId(state);
  const slot = state.slots.find((s) => s.workerId === workerId) ?? state.slots[0];
  const controllable = isSlotControllable(slot);
  const emptyState: MusicPlayerControlState = {
    paused: false,
    volume: 100,
    loop: 'none',
    isAutoplay: false,
    activeFilter: null,
  };
  const controlState = slot && controllable ? slotToControlState(slot) : emptyState;

  await message.edit({
    content: null,
    embeds: [buildFleetEmbed(state)],
    files: [],
    components: [
      buildFleetSlotSelectRow(workerId),
      buildFleetFeaturesRow(workerId, controllable),
      ...buildFleetControlRows(workerId, controlState, !controllable),
    ],
  });

  return true;
}

export async function deployMasterPanel(client: any, guildId: string, channel: any) {
  const { purgePanelChannel } = await import('@/music/panel');
  const { setMusicPanel } = await import('@/music/db/musicDb');

  await purgePanelChannel(channel);

  const state = await getFleetState(guildId);
  const workerId = pickDefaultWorkerId(state);
  const slot = state.slots[0];
  const controlState = slotToControlState(slot);

  const message = await channel.send({
    embeds: [buildFleetEmbed(state)],
    components: [
      buildFleetSlotSelectRow(workerId),
      buildFleetFeaturesRow(workerId, false),
      ...buildFleetControlRows(workerId, controlState, true),
    ],
  });

  await setMusicPanel(guildId, channel.id, message.id);
  return message;
}

export async function syncMasterPanelIdle(client: any, guildId: string) {
  return renderMasterPanel(client, guildId);
}
