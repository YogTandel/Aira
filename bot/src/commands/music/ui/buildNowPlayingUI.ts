import {
  buildActiveMusicControlRows,
  buildDisabledMusicControlRows,
  type DisabledControlLabel,
} from '@/music/ui/buildMusicControls';
import {
  buildMusicardV2ControlsOnly,
  buildSingleMusicardV2Payload,
  MUSICARD_FILENAME,
  type MusicardActionRows,
} from '@/music/ui/buildMusicardV2';
import { getPlayerControlState, type MusicPlayerControlState } from '@/music/playerControls';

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
): MusicardActionRows {
  if (controls.kind === 'disabled') {
    return buildDisabledMusicControlRows(controls.label) as MusicardActionRows;
  }

  return buildActiveMusicControlRows(
    resolveActiveState(controls, paused),
    idPrefix,
  ) as MusicardActionRows;
}

/** Components V2 musicard + control rows below the image. */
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

  return buildSingleMusicardV2Payload(
    musicard,
    buildActiveMusicControlRows(state, idPrefix) as MusicardActionRows,
  );
}

/**
 * Edit payload that replaces the musicard image (and refreshes control rows).
 */
export function buildNowPlayingEditPayload(
  musicard: Buffer,
  playerOrPaused: any | boolean = false,
  controls?: NowPlayingControls,
  idPrefix = 'music',
) {
  const paused =
    typeof playerOrPaused === 'boolean' ? playerOrPaused : Boolean(playerOrPaused?.paused);

  const rows = controls
    ? buildControlRows(controls, paused, idPrefix)
    : (buildActiveMusicControlRows(
        typeof playerOrPaused === 'boolean'
          ? resolveActiveState({ kind: 'active' }, playerOrPaused)
          : getPlayerControlState(playerOrPaused),
        idPrefix,
      ) as MusicardActionRows);

  return buildSingleMusicardV2Payload(musicard, rows);
}

export function buildNowPlayingStatePayload(musicard: Buffer, controls: NowPlayingControls) {
  const paused = controls.kind === 'active' ? (controls.state?.paused ?? false) : false;
  return buildNowPlayingEditPayload(musicard, paused, controls);
}

/** Swap controls only — keep the existing V2 gallery attachment. */
export function buildNowPlayingControlsOnly(controls: NowPlayingControls, player?: any) {
  const rows =
    controls.kind === 'disabled'
      ? buildControlRows(controls)
      : (buildActiveMusicControlRows(
          controls.state ?? (player ? getPlayerControlState(player) : resolveActiveState(controls)),
        ) as MusicardActionRows);

  return buildMusicardV2ControlsOnly({
    fileNames: [MUSICARD_FILENAME],
    components: rows,
  });
}
