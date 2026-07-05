import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from 'discord.js';

import { musicIcons } from '@/music/musicIcons';
import { getLoopLabel, type MusicPlayerControlState } from '@/music/playerControls';
import type { WorkerId } from '@/music/fleet/types';
import { playerLabel } from '@/music/fleet/guildWorkers';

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

export function buildFleetSlotSelectRow(selectedWorkerId: WorkerId, presentWorkers: WorkerId[]) {
  if (presentWorkers.length < 2) return null;

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('music:fleet:slot')
      .setPlaceholder('Control player…')
      .addOptions(
        presentWorkers.map((id) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(playerLabel(id))
            .setValue(id)
            .setDefault(id === selectedWorkerId),
        ),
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

export function buildFleetControlRows(
  workerId: WorkerId,
  state: MusicPlayerControlState,
  disabled: boolean,
) {
  return [playbackRow(workerId, state, disabled), utilityRow(workerId, state, disabled), extraRow(workerId, disabled)];
}
