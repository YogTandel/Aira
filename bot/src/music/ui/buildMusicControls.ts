import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from 'discord.js';

import {
  getFilterLabel,
  getLoopLabel,
  type MusicFilterId,
  type MusicPlayerControlState,
} from '@/music/playerControls';

export type DisabledControlLabel = 'Skipped' | 'Stopped' | 'Ended';

const FILTER_OPTIONS: MusicFilterId[] = [
  'none',
  'bassboost',
  'nightcore',
  'vaporwave',
  '8d',
  'karaoke',
  'slowmode',
];

function playbackRow(state: MusicPlayerControlState, disabled = false) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('music:stop')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('⏺')
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId(state.paused ? 'music:resume' : 'music:pause')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji(state.paused ? '▶' : '⏸')
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId('music:skip')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('⏭')
      .setDisabled(disabled),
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
    new ButtonBuilder()
      .setCustomId('music:voldown')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('🔉')
      .setLabel(`${state.volume}%`)
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId('music:volup')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('🔊')
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId('music:queue')
      .setStyle(ButtonStyle.Secondary)
      .setEmoji('📋')
      .setLabel('Queue')
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId('music:loop')
      .setStyle(loopStyle)
      .setEmoji(state.loop === 'track' ? '🔂' : '🔁')
      .setLabel(getLoopLabel(state.loop))
      .setDisabled(disabled),
    new ButtonBuilder()
      .setCustomId('music:autoplay')
      .setStyle(state.isAutoplay ? ButtonStyle.Success : ButtonStyle.Secondary)
      .setEmoji('♾️')
      .setLabel(state.isAutoplay ? 'On' : 'Auto')
      .setDisabled(disabled),
  );
}

function filterRow(state: MusicPlayerControlState, disabled = false) {
  const active = state.activeFilter ?? 'none';

  const menu = new StringSelectMenuBuilder()
    .setCustomId('music:filters')
    .setPlaceholder(`Filter · ${getFilterLabel(active)}`)
    .setDisabled(disabled)
    .addOptions(
      FILTER_OPTIONS.map((id) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(getFilterLabel(id))
          .setValue(id)
          .setDefault(id === active),
      ),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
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
  return [playbackRow(state), utilityRow(state), filterRow(state)];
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
    filterRow(emptyState, true),
    statusRow(label),
  ];
}
