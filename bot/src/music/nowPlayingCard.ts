import {
  buildNowPlayingControlsOnly,
  buildNowPlayingEditPayload,
  buildNowPlayingStatePayload,
  type NowPlayingControls,
} from '@/commands/music/ui/buildNowPlayingUI';
import { normalizeAlbumArt } from '@/music/albumArt';
import { getEnrichedTrackInfo } from '@/music/spotifyApi';
import { getMusicSettings } from '@/music/db/musicDb';
import { getPlayerControlState } from '@/music/playerControls';
import { isWorkerBot } from '@/config/botRole';
import { renderMusicCard } from '@/music/musicardRender';
import { formatTrackTime } from '@/music/utils';
import { getPlayerVolumePercent } from '@/music/volume';
import { getPlayerPositionMs } from '@/music/playerPosition';

const messageCardCache = new Map<string, Buffer>();

export type NowPlayingTrackInput = {
  trackName: string;
  artistName: string;
  albumArt: string;
  isExplicit?: boolean;
  timeStart: string;
  timeEnd: string;
  progressBar: number;
  volumeBar: number;
};

export function cacheMusicard(messageId: string, buffer: Buffer) {
  messageCardCache.set(messageId, buffer);
}

export function getCachedMusicard(messageId: string) {
  return messageCardCache.get(messageId);
}

export function resolveMusicardBuffer(player: any, message?: { id?: string }) {
  const messageId = message?.id ?? player?.message?.id;
  return (
    player?.lastMusicard ??
    (messageId ? getCachedMusicard(messageId) : undefined)
  );
}

export function trackInfoToCardInput(player: any, track: any): NowPlayingTrackInput {
  const info = getEnrichedTrackInfo(track);
  const lengthMs = info.length ?? 0;
  const position = getPlayerPositionMs(player);
  const progressPercent = lengthMs
    ? Math.min(100, Math.round((position / lengthMs) * 100))
    : 0;

  return {
    trackName: String(info.title ?? 'Unknown Track'),
    artistName: String(info.author ?? 'Unknown Artist'),
    albumArt: normalizeAlbumArt(info.thumbnail),
    isExplicit: Boolean(info.isExplicit),
    timeStart: formatTrackTime(position),
    timeEnd: formatTrackTime(lengthMs),
    progressBar: progressPercent,
    volumeBar: getPlayerVolumePercent(player),
  };
}

export async function renderNowPlayingCard(player: any, track: any) {
  const { theme, mode } = await getMusicSettings(player.guildId);
  const buffer = await renderMusicCard(theme, trackInfoToCardInput(player, track), mode);
  player.lastMusicard = buffer;

  const messageId = player?.message?.id;
  if (messageId) cacheMusicard(messageId, buffer);

  return buffer;
}

function activeControls(player: any): NowPlayingControls {
  return { kind: 'active', state: getPlayerControlState(player) };
}

export async function syncNowPlayingMessage(
  message: any,
  player: any,
  options?: { musicard?: Buffer; rerender?: boolean },
) {
  if (!message) return false;

  let musicard = options?.musicard ?? resolveMusicardBuffer(player, message);

  if (options?.rerender && player?.current) {
    musicard = await renderNowPlayingCard(player, player.current);
  }

  const controls = activeControls(player);

  if (musicard) {
    await message.edit(buildNowPlayingEditPayload(musicard, player, controls));
    cacheMusicard(message.id, musicard);
    return true;
  }

  await message.edit(buildNowPlayingControlsOnly(controls, player));
  return true;
}

export async function editNowPlayingState(
  message: any,
  musicard: Buffer | undefined,
  controls: NowPlayingControls,
  player?: any,
) {
  if (!message) return false;

  if (controls.kind === 'active') {
    await message.edit(buildNowPlayingControlsOnly(controls, player));
    return true;
  }

  if (musicard) {
    await message.edit(buildNowPlayingStatePayload(musicard, controls));
    cacheMusicard(message.id, musicard);
    return true;
  }

  await message.edit(buildNowPlayingControlsOnly(controls, player));
  return true;
}

export function stopNowPlayingUpdater(player: any) {
  if (player._npUpdateTimer) {
    clearInterval(player._npUpdateTimer);
    player._npUpdateTimer = null;
  }
}

export function startNowPlayingUpdater(player: any, _client: any) {
  if (isWorkerBot()) return;

  stopNowPlayingUpdater(player);

  // Deliberately do not rebuild/upload the PNG on a timer. Rendering the card
  // every five seconds (especially Melt's blur pass) competed with Lavalink on
  // the same host and caused periodic audio underruns. Track-start and control
  // handlers still update the card immediately; only the decorative progress
  // animation is static between those events.
}
