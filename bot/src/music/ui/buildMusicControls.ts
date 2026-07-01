import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

import { musicIcons } from '@/music/musicIcons';
import { getLoopLabel, type MusicPlayerControlState } from '@/music/playerControls';

export type DisabledControlLabel = 'Skipped' | 'Stopped' | 'Ended';

function emojiBtn(
  customId: string,
  icon: { id: string; name: string },
  label: string,
  disabled = false,
  style = ButtonStyle.Secondary,
) {
  return new ButtonBuilder()
    .setCustomId(customId)
    .setStyle(style)
    .setLabel(label)
    .setEmoji({ id: icon.id, name: icon.name })
    .setDisabled(disabled);
}

function playbackRow(state: MusicPlayerControlState, disabled = false) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    emojiBtn('music:previous', musicIcons.previous, 'Previous', disabled),
    emojiBtn(
      state.paused ? 'music:resume' : 'music:pause',
      musicIcons.pause,
      state.paused ? 'Resume' : 'Pause',
      disabled,
    ),
    emojiBtn('music:forward', musicIcons.skip, 'Forward', disabled),
    emojiBtn('music:skip', musicIcons.next, 'Skip', disabled),
    emojiBtn('music:replay', musicIcons.replay, 'Replay', disabled),
  );
}

function utilityRow(state: MusicPlayerControlState, disabled = false) {
  const loopStyle =
    state.loop === 'none'
      ? ButtonStyle.Secondary
      : state.loop === 'track'
        ? ButtonStyle.Primary
        : ButtonStyle.Success;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    emojiBtn('music:voldown', musicIcons.volDown, 'Vol −', disabled),
    emojiBtn('music:loop', musicIcons.loop, getLoopLabel(state.loop), disabled, loopStyle),
    emojiBtn('music:stop', musicIcons.stop, 'Stop', disabled),
    emojiBtn('music:shuffle', musicIcons.shuffle, 'Shuffle', disabled),
    emojiBtn('music:volup', musicIcons.volUp, 'Vol +', disabled),
  );
}

function extraRow(disabled = false) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    emojiBtn('music:queue', musicIcons.queue, 'Queue', disabled),
    emojiBtn('music:favorite', musicIcons.favorite, 'Favorite', disabled),
    emojiBtn('music:playlist', musicIcons.playlist, 'Playlist', disabled),
  );
}

function statusRow(label: DisabledControlLabel) {
  const style =
    label === 'Skipped'
      ? ButtonStyle.Success
      : label === 'Stopped'
        ? ButtonStyle.Danger
        : ButtonStyle.Secondary;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('music:status')
      .setStyle(style)
      .setLabel(label)
      .setDisabled(true),
  );
}

export function buildActiveMusicControlRows(state: MusicPlayerControlState) {
  return [playbackRow(state), utilityRow(state), extraRow()];
}

export function buildDisabledMusicControlRows(label: DisabledControlLabel) {
  const emptyState: MusicPlayerControlState = {
    paused: false,
    volume: 100,
    loop: 'none',
    isAutoplay: false,
    activeFilter: null,
  };

  return [
    playbackRow(emptyState, true),
    utilityRow(emptyState, true),
    extraRow(true),
    statusRow(label),
  ];
}

export function buildIdleMusicControlRows() {
  const emptyState: MusicPlayerControlState = {
    paused: false,
    volume: 100,
    loop: 'none',
    isAutoplay: false,
    activeFilter: null,
  };

  return [playbackRow(emptyState, true), utilityRow(emptyState, true), extraRow(true)];
}
