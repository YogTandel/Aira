import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from 'discord.js';

import { musicIcons } from '@/music/musicIcons';
import { getLoopLabel, type MusicPlayerControlState } from '@/music/playerControls';
import type { FleetSlot, WorkerId } from '@/music/fleet/types';
import { playerLabel } from '@/music/fleet/guildWorkers';

const SLOT_DESC_MAX = 100;

function truncate(text: string, max = SLOT_DESC_MAX) {
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function formatFleetSlotDescription(slot: FleetSlot | undefined) {
  if (!slot?.voiceChannelId) {
    return 'Ready — send a song';
  }

  if (slot.status === 'connecting') {
    return truncate(`Connecting to #${slot.voiceChannelName ?? 'voice'}`);
  }

  const channel = slot.voiceChannelName ? `#${slot.voiceChannelName}` : 'In voice';

  if (slot.status === 'paused' && slot.trackTitle) {
    return truncate(`Paused · ${channel} · ${slot.trackTitle}`);
  }

  if (slot.status === 'playing' && slot.trackTitle) {
    return truncate(`${channel} · ${slot.trackTitle}`);
  }

  if (slot.status === 'playing' || slot.status === 'paused') {
    return truncate(`${slot.status === 'paused' ? 'Paused' : 'Playing'} · ${channel}`);
  }

  return truncate(`In ${channel} — send a song`);
}

function fleetBtn(
  workerId: WorkerId,
  action: string,
  icon: { id: string; name: string },
  label: string,
  disabled = false,
  style = ButtonStyle.Secondary,
) {
  return new ButtonBuilder()
    .setCustomId(`music:${workerId}:${action}`)
    .setStyle(style)
    .setLabel(label)
    .setEmoji({ id: icon.id, name: icon.name })
    .setDisabled(disabled);
}

function fleetSharedBtn(
  action: string,
  icon: { id: string; name: string },
  label: string,
  disabled = false,
  style = ButtonStyle.Secondary,
) {
  return new ButtonBuilder()
    .setCustomId(`music:fleet:${action}`)
    .setStyle(style)
    .setLabel(label)
    .setEmoji({ id: icon.id, name: icon.name })
    .setDisabled(disabled);
}

export function buildFleetSlotSelectRow(
  selectedWorkerId: WorkerId,
  presentWorkers: WorkerId[],
  slots: FleetSlot[] = [],
) {
  if (presentWorkers.length < 2) return null;

  const slotByWorker = new Map(slots.map((slot) => [slot.workerId, slot]));

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('music:fleet:slot')
      .setPlaceholder('Control player…')
      .addOptions(
        presentWorkers.map((id) => {
          const option = new StringSelectMenuOptionBuilder()
            .setLabel(playerLabel(id))
            .setDescription(formatFleetSlotDescription(slotByWorker.get(id)))
            .setValue(id)
            .setDefault(id === selectedWorkerId);

          return option;
        }),
      ),
  );
}

export function buildFleetFeaturesRow(workerId: WorkerId, enabled: boolean) {
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`music:${workerId}:features`)
      .setPlaceholder('More Features…')
      .setDisabled(!enabled)
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel('Current Lyrics')
          .setDescription('Find the current track lyrics')
          .setValue('current')
          .setEmoji('📄'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Live Lyrics')
          .setDescription('Sync lyrics with the playing track')
          .setValue('live')
          .setEmoji('🎤'),
      ),
  );
}

export function buildFleetSharedFeaturesRow(enabled = false) {
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('music:fleet:features')
      .setPlaceholder('More Features…')
      .setDisabled(!enabled)
      .addOptions(
        new StringSelectMenuOptionBuilder()
          .setLabel('Current Lyrics')
          .setDescription('Find the current track lyrics')
          .setValue('current')
          .setEmoji('📄'),
        new StringSelectMenuOptionBuilder()
          .setLabel('Live Lyrics')
          .setDescription('Sync lyrics with the playing track')
          .setValue('live')
          .setEmoji('🎤'),
      ),
  );
}

function playbackRow(workerId: WorkerId, state: MusicPlayerControlState, disabled: boolean) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    fleetBtn(workerId, 'previous', musicIcons.previous, 'Previous', disabled),
    fleetBtn(
      workerId,
      state.paused ? 'resume' : 'pause',
      musicIcons.pause,
      state.paused ? 'Resume' : 'Pause',
      disabled,
    ),
    fleetBtn(workerId, 'forward', musicIcons.skip, 'Forward', disabled),
    fleetBtn(workerId, 'skip', musicIcons.next, 'Skip', disabled),
    fleetBtn(workerId, 'replay', musicIcons.replay, 'Replay', disabled),
  );
}

function utilityRow(workerId: WorkerId, state: MusicPlayerControlState, disabled: boolean) {
  const loopStyle =
    state.loop === 'none'
      ? ButtonStyle.Secondary
      : state.loop === 'track'
        ? ButtonStyle.Primary
        : ButtonStyle.Success;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    fleetBtn(workerId, 'voldown', musicIcons.volDown, 'Vol −', disabled),
    fleetBtn(workerId, 'loop', musicIcons.loop, getLoopLabel(state.loop), disabled, loopStyle),
    fleetBtn(workerId, 'stop', musicIcons.stop, 'Stop', disabled),
    fleetBtn(workerId, 'shuffle', musicIcons.shuffle, 'Shuffle', disabled),
    fleetBtn(workerId, 'volup', musicIcons.volUp, 'Vol +', disabled),
  );
}

function extraRow(workerId: WorkerId, disabled: boolean) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    fleetBtn(workerId, 'queue', musicIcons.queue, 'Queue', disabled),
    fleetBtn(workerId, 'favorite', musicIcons.favorite, 'Favorite', disabled),
    fleetBtn(workerId, 'playlist', musicIcons.playlist, 'Playlist', disabled),
  );
}

function sharedPlaybackRow(disabled: boolean, state: MusicPlayerControlState) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    fleetSharedBtn('previous', musicIcons.previous, 'Previous', disabled),
    fleetSharedBtn(
      'pause',
      musicIcons.pause,
      state.paused ? 'Resume' : 'Pause',
      disabled,
    ),
    fleetSharedBtn('forward', musicIcons.skip, 'Forward', disabled),
    fleetSharedBtn('skip', musicIcons.next, 'Skip', disabled),
    fleetSharedBtn('replay', musicIcons.replay, 'Replay', disabled),
  );
}

function sharedUtilityRow(disabled: boolean, state: MusicPlayerControlState) {
  const loopStyle =
    state.loop === 'none'
      ? ButtonStyle.Secondary
      : state.loop === 'track'
        ? ButtonStyle.Primary
        : ButtonStyle.Success;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    fleetSharedBtn('voldown', musicIcons.volDown, 'Vol −', disabled),
    fleetSharedBtn('loop', musicIcons.loop, getLoopLabel(state.loop), disabled, loopStyle),
    fleetSharedBtn('stop', musicIcons.stop, 'Stop', disabled),
    fleetSharedBtn('shuffle', musicIcons.shuffle, 'Shuffle', disabled),
    fleetSharedBtn('volup', musicIcons.volUp, 'Vol +', disabled),
  );
}

function sharedExtraRow(disabled: boolean) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    fleetSharedBtn('queue', musicIcons.queue, 'Queue', disabled),
    fleetSharedBtn('favorite', musicIcons.favorite, 'Favorite', disabled),
    fleetSharedBtn('playlist', musicIcons.playlist, 'Playlist', disabled),
  );
}

export function buildFleetSharedControlRows(
  disabled: boolean,
  state: MusicPlayerControlState,
) {
  return [sharedPlaybackRow(disabled, state), sharedUtilityRow(disabled, state), sharedExtraRow(disabled)];
}

/** Panel controls — routes to the player in the user's voice channel. */
export function buildFleetSharedPanelComponents(options: {
  controllable: boolean;
  controlState: MusicPlayerControlState;
}) {
  const disabled = !options.controllable;
  return [
    buildFleetSharedFeaturesRow(options.controllable),
    ...buildFleetSharedControlRows(disabled, options.controlState),
  ];
}

export function buildFleetControlRows(
  workerId: WorkerId,
  state: MusicPlayerControlState,
  disabled: boolean,
) {
  return [playbackRow(workerId, state, disabled), utilityRow(workerId, state, disabled), extraRow(workerId, disabled)];
}

export function buildFleetPlayerPanelComponents(
  workerId: WorkerId,
  controlState: MusicPlayerControlState,
  controllable: boolean,
) {
  return [
    buildFleetFeaturesRow(workerId, controllable),
    ...buildFleetControlRows(workerId, controlState, !controllable),
  ];
}

export function buildFleetPanelComponents(
  _selectedWorkerId: WorkerId,
  _presentWorkers: WorkerId[],
  _slots: FleetSlot[],
  controlState: MusicPlayerControlState,
  controllable: boolean,
) {
  return buildFleetSharedPanelComponents({ controllable, controlState });
}

/** @deprecated use buildFleetPanelComponents */
export function buildUnifiedFleetPanelComponents(
  selectedWorkerId: WorkerId,
  presentWorkers: WorkerId[],
  slots: FleetSlot[],
  controlState: MusicPlayerControlState,
  controllable: boolean,
) {
  const rows: (
    | ActionRowBuilder<StringSelectMenuBuilder>
    | ActionRowBuilder<ButtonBuilder>
  )[] = [];

  const slotSelect = buildFleetSlotSelectRow(selectedWorkerId, presentWorkers, slots);
  if (slotSelect) rows.push(slotSelect);

  rows.push(buildFleetFeaturesRow(selectedWorkerId, controllable));
  rows.push(...buildFleetControlRows(selectedWorkerId, controlState, !controllable));

  return rows;
}
