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

function playbackRow(state: MusicPlayerControlState, disabled = false, idPrefix = 'music') {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    emojiBtn(`${idPrefix}:previous`, musicIcons.previous, 'Previous', disabled),
    emojiBtn(
      state.paused ? `${idPrefix}:resume` : `${idPrefix}:pause`,
      musicIcons.pause,
      state.paused ? 'Resume' : 'Pause',
      disabled,
    ),
    emojiBtn(`${idPrefix}:forward`, musicIcons.skip, 'Forward', disabled),
    emojiBtn(`${idPrefix}:skip`, musicIcons.next, 'Skip', disabled),
    emojiBtn(`${idPrefix}:replay`, musicIcons.replay, 'Replay', disabled),
  );
}

function utilityRow(state: MusicPlayerControlState, disabled = false, idPrefix = 'music') {
  const loopStyle =
    state.loop === 'none'
      ? ButtonStyle.Secondary
      : state.loop === 'track'
        ? ButtonStyle.Primary
        : ButtonStyle.Success;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    emojiBtn(`${idPrefix}:voldown`, musicIcons.volDown, 'Vol −', disabled),
    emojiBtn(`${idPrefix}:loop`, musicIcons.loop, getLoopLabel(state.loop), disabled, loopStyle),
    emojiBtn(`${idPrefix}:stop`, musicIcons.stop, 'Stop', disabled),
    emojiBtn(`${idPrefix}:shuffle`, musicIcons.shuffle, 'Shuffle', disabled),
    emojiBtn(`${idPrefix}:volup`, musicIcons.volUp, 'Vol +', disabled),
  );
}

function extraRow(disabled = false, idPrefix = 'music') {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    emojiBtn(`${idPrefix}:queue`, musicIcons.queue, 'Queue', disabled),
    emojiBtn(`${idPrefix}:favorite`, musicIcons.favorite, 'Favorite', disabled),
    emojiBtn(`${idPrefix}:playlist`, musicIcons.playlist, 'Playlist', disabled),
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

export function buildActiveMusicControlRows(
  state: MusicPlayerControlState,
  idPrefix = 'music',
) {
  return [
    playbackRow(state, false, idPrefix),
    utilityRow(state, false, idPrefix),
    extraRow(false, idPrefix),
  ];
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

  // Keep buttons clickable on the idle setup card so it doesn't look "stuck/grayed out".
  // Handlers already reply "No active player" / "Nothing is playing" when idle.
  return [playbackRow(emptyState, false), utilityRow(emptyState, false), extraRow(false)];
}
