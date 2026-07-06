import { normalizeAlbumArt } from '@/music/albumArt';
import { getPlayerControlState } from '@/music/playerControls';
import { getEnrichedTrackInfo } from '@/music/spotifyApi';
import { getPlayerPositionMs } from '@/music/playerPosition';
import type { FleetSlot, FleetSlotStatus, WorkerId } from '@/music/fleet/types';
import { env } from '@/config/env';

export function buildFleetSlotFromPlayer(
  workerId: WorkerId,
  guildId: string,
  client: any,
  player: any,
): FleetSlot {
  const guild = client.guilds.cache.get(guildId);
  const voiceChannel = player?.voiceChannel
    ? guild?.channels.cache.get(player.voiceChannel)
    : null;

  const track = player?.current;
  const info = track ? getEnrichedTrackInfo(track) : null;
  const controls = player ? getPlayerControlState(player) : null;

  let status: FleetSlotStatus = 'idle';
  if (player?.connected) {
    if (player.paused && track) status = 'paused';
    else if (player.playing || track) status = 'playing';
    else if (!track && player.connected) status = 'connecting';
    else status = 'idle';
  }

  const members = voiceChannel?.members?.filter((m: any) => !m.user?.bot)?.size ?? 0;

  return {
    workerId,
    botUserId: client.user?.id ?? env.CLIENT_ID,
    status: player?.connected && !track && !player.playing ? 'connecting' : status,
    voiceChannelId: player?.voiceChannel ?? null,
    voiceChannelName: voiceChannel?.name ?? null,
    trackTitle: info?.title ?? track?.info?.title ?? null,
    trackAuthor: info?.author ?? track?.info?.author ?? null,
    trackAlbum: track?.spotifyMeta?.album ?? null,
    trackArtUrl: normalizeAlbumArt(info?.thumbnail) || null,
    positionMs: getPlayerPositionMs(player),
    durationMs: info?.length ?? track?.info?.duration ?? 0,
    memberCount: members,
    paused: Boolean(player?.paused),
    loop: controls?.loop ?? 'none',
    volume: controls?.volume ?? 100,
    updatedAt: Date.now(),
  };
}

export function buildIdleFleetSlot(workerId: WorkerId, botUserId: string): FleetSlot {
  return {
    workerId,
    botUserId,
    status: 'idle',
    voiceChannelId: null,
    voiceChannelName: null,
    trackTitle: null,
    trackAuthor: null,
    trackAlbum: null,
    trackArtUrl: null,
    positionMs: 0,
    durationMs: 0,
    memberCount: 0,
    paused: false,
    loop: 'none',
    volume: 100,
    updatedAt: Date.now(),
  };
}
