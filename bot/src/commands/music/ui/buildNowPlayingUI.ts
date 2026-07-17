import { AttachmentBuilder, EmbedBuilder } from 'discord.js';

import {
  buildActiveMusicControlRows,
  buildDisabledMusicControlRows,
  type DisabledControlLabel,
} from '@/music/ui/buildMusicControls';
import {
  getPlayerControlState,
  type MusicPlayerControlState,
} from '@/music/playerControls';

export type NowPlayingControls =
  | { kind: 'active'; state?: MusicPlayerControlState }
  | { kind: 'disabled'; label: DisabledControlLabel };

const CARD_FILENAME = 'nowplaying.png';

function resolveActiveState(controls: NowPlayingControls, paused = false) {
  if (controls.kind === 'active' && controls.state) {
    return controls.state;
  }

  return {
    paused,
    volume: 100,
    loop: 'none' as const,
    isAutoplay: false,
    activeFilter: null,
  };
}

function buildControlRows(
  controls: NowPlayingControls,
  paused = false,
  idPrefix = 'music',
) {
  if (controls.kind === 'disabled') {
    return buildDisabledMusicControlRows(controls.label);
  }

  return buildActiveMusicControlRows(resolveActiveState(controls, paused), idPrefix);
}

function musicardAttachment(musicard: Buffer) {
  return new AttachmentBuilder(musicard, { name: CARD_FILENAME });
}

/** Same pattern as fleet: image-only embed + attachment (reliable Discord image replace). */
function musicardEmbedPayload(musicard: Buffer) {
  return {
    content: null,
    embeds: [new EmbedBuilder().setImage(`attachment://${CARD_FILENAME}`)],
    files: [musicardAttachment(musicard)],
    // Drop previous attachments so Discord doesn't keep the idle "Drop a song here" art.
    attachments: [] as [],
  };
}

/** riffy-music-bot style: musicard embed + control rows. */
export function buildNowPlayingPayload(
  musicard: Buffer,
  playerOrPaused: any | boolean = false,
  idPrefix = 'music',
) {
  const state =
    typeof playerOrPaused === 'boolean'
      ? {
          paused: playerOrPaused,
          volume: 100,
          loop: 'none' as const,
          isAutoplay: false,
          activeFilter: null,
        }
      : getPlayerControlState(playerOrPaused);

  return {
    ...musicardEmbedPayload(musicard),
    components: buildActiveMusicControlRows(state, idPrefix),
  };
}

/**
 * Edit payload that *replaces* the musicard image.
 * Uses an embed image (like fleet) so Discord reliably swaps the card art.
 */
export function buildNowPlayingEditPayload(
  musicard: Buffer,
  playerOrPaused: any | boolean = false,
  controls?: NowPlayingControls,
  idPrefix = 'music',
) {
  const paused =
    typeof playerOrPaused === 'boolean'
      ? playerOrPaused
      : Boolean(playerOrPaused?.paused);

  const rows = controls
    ? buildControlRows(controls, paused, idPrefix)
    : buildActiveMusicControlRows(
        typeof playerOrPaused === 'boolean'
          ? resolveActiveState({ kind: 'active' }, playerOrPaused)
          : getPlayerControlState(playerOrPaused),
        idPrefix,
      );

  return {
    ...musicardEmbedPayload(musicard),
    components: rows,
  };
}

export function buildNowPlayingStatePayload(
  musicard: Buffer,
  controls: NowPlayingControls,
) {
  const paused = controls.kind === 'active' ? (controls.state?.paused ?? false) : false;
  return buildNowPlayingEditPayload(musicard, paused, controls);
}

/** Swap controls only — keep the existing attachment/embed. */
export function buildNowPlayingControlsOnly(
  controls: NowPlayingControls,
  player?: any,
) {
  const rows =
    controls.kind === 'disabled'
      ? buildControlRows(controls)
      : buildActiveMusicControlRows(
          controls.state ?? (player ? getPlayerControlState(player) : resolveActiveState(controls)),
        );

  return { components: rows };
}
