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

/** riffy-music-bot style: image attachment + control rows (no Components V2 container). */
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
    files: [{ attachment: musicard, name: 'nowplaying.png' }],
    components: buildActiveMusicControlRows(state, idPrefix),
  };
}

/**
 * Edit payload that *replaces* the musicard image.
 * Discord.js keeps existing attachments if `attachments` is omitted — that left the
 * gray idle "Drop a song here" art stuck on the setup panel while a new file was added.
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
    files: [{ attachment: musicard, name: 'nowplaying.png' }],
    // Drop previous attachments so the new nowplaying.png is what Discord shows.
    attachments: [],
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

/** Swap controls only — keep the existing attachment. */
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
