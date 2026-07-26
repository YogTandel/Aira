import {
  buildNowPlayingControlsOnly,
  buildNowPlayingEditPayload,
  buildNowPlayingStatePayload,
  type NowPlayingControls,
} from '@/commands/music/ui/buildNowPlayingUI';
import { normalizeAlbumArt } from '@/music/albumArt';
import { shortPlayerBadge } from '@/music/cardBadges';
import { getEnrichedTrackInfo } from '@/music/spotifyApi';
import { getMusicSettings } from '@/music/db/musicDb';
import { getPlayerControlState } from '@/music/playerControls';
import { renderMusicCard } from '@/music/musicardRender';
import { trackRequesterLabel } from '@/music/trackRequester';
import { formatDurationLabel } from '@/music/utils';
import { getPlayerVolumePercent } from '@/music/volume';

const messageCardCache = new Map<string, Buffer>();

export type NowPlayingTrackInput = {
  trackName: string;
  artistName: string;
  albumArt: string;
  isExplicit?: boolean;
  status: 'playing' | 'paused';
  durationLabel?: string;
  requestedBy?: string;
  playerBadge?: string;
  volumeBar?: number;
};

export function cacheMusicard(messageId: string, buffer: Buffer) {
  messageCardCache.set(messageId, buffer);
}

export function getCachedMusicard(messageId: string) {
  return messageCardCache.get(messageId);
}

export function resolveMusicardBuffer(player: any, message?: { id?: string }) {
  const messageId = message?.id ?? player?.message?.id;
  return player?.lastMusicard ?? (messageId ? getCachedMusicard(messageId) : undefined);
}

export function trackInfoToCardInput(
  player: any,
  track: any,
  options?: { playerBadge?: string },
): NowPlayingTrackInput {
  const info = getEnrichedTrackInfo(track);

  return {
    trackName: String(info.title ?? 'Unknown Track'),
    artistName: String(info.author ?? 'Unknown Artist'),
    albumArt: normalizeAlbumArt(info.thumbnail),
    isExplicit: Boolean(info.isExplicit),
    status: player?.paused ? 'paused' : 'playing',
    durationLabel: formatDurationLabel(Number(info.length ?? 0)),
    requestedBy: trackRequesterLabel(track),
    playerBadge: options?.playerBadge ?? shortPlayerBadge('0'),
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
