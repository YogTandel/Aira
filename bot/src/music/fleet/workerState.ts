import { normalizeAlbumArt } from '@/music/albumArt';
import { getPlayerControlState } from '@/music/playerControls';
import { getEnrichedTrackInfo } from '@/music/spotifyApi';
import { getPlayerPositionMs } from '@/music/playerPosition';
import type { FleetSlot, FleetSlotStatus, WorkerId } from '@/music/fleet/types';
import { trackRequesterLabel } from '@/music/trackRequester';
import { env } from '@/config/env';

export function buildFleetSlotFromPlayer(
  workerId: WorkerId,
  guildId: string,
  client: any,
  player: any,
): FleetSlot {
  const guild = client.guilds.cache.get(guildId);
  const voiceChannel = player?.voiceChannel ? guild?.channels.cache.get(player.voiceChannel) : null;

  const track = player?.current;
  const info = track ? getEnrichedTrackInfo(track) : null;
  const controls = player ? getPlayerControlState(player) : null;

  let status: FleetSlotStatus = 'idle';
  if (player?.connected) {
    if (player.paused && track) status = 'paused';
    else if (player.playing && track) status = 'playing';
    // Track loaded but playback flag not flipped yet — still treat as active so
    // standard panels don't get wiped by a null-title idle publish.
    else if (track) status = player.paused ? 'paused' : 'playing';
    else if (player.connected) status = 'connecting';
  }

  const members = voiceChannel?.members?.filter((m: any) => !m.user?.bot)?.size ?? 0;
  const active = status === 'playing' || status === 'paused';

  return {
    workerId,
    botUserId: client.user?.id ?? env.CLIENT_ID,
    status: player?.connected && !track && !player.playing ? 'connecting' : status,
    voiceChannelId: player?.voiceChannel ?? null,
    voiceChannelName: voiceChannel?.name ?? null,
    trackTitle: active ? (info?.title ?? track?.info?.title ?? null) : null,
    trackAuthor: active ? (info?.author ?? track?.info?.author ?? null) : null,
    trackAlbum: active ? (track?.spotifyMeta?.album ?? null) : null,
    trackArtUrl: active ? normalizeAlbumArt(info?.thumbnail) || null : null,
    trackRequester: active ? (trackRequesterLabel(track) ?? null) : null,
    positionMs: active ? getPlayerPositionMs(player) : 0,
    durationMs: active ? (info?.length ?? 0) : 0,
    memberCount: members,
    paused: Boolean(player?.paused) && active,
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
    trackRequester: null,
    positionMs: 0,
    durationMs: 0,
    memberCount: 0,
    paused: false,
    loop: 'none',
    volume: 100,
    updatedAt: Date.now(),
  };
}
