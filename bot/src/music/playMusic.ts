import { icons } from '@/utils/icons';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import {
  enqueueResolvedMusic,
  resolveMusicQuery,
} from '@/music/resolve';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import {
  assertPlayVoice,
  getOrCreateMusicPlayer,
} from '@/music/utils';
import { fetchPanelMessage } from '@/music/panel';
import { logger } from '@/utils/logger';

export type PlayMusicResult =
  | { ok: true; title?: string; count?: number; type: 'track' | 'playlist' }
  | {
      ok: false;
      reason:
        | 'no_voice'
        | 'wrong_voice'
        | 'no_riffy'
        | 'no_lavalink'
        | 'no_player'
        | 'empty'
        | 'spotify_api'
        | 'error'
        | 'play_failed';
    };

function mapResolveReason(reason: string): PlayMusicResult {
  if (reason === 'spotify_api') return { ok: false, reason: 'spotify_api' };
  if (reason === 'error') return { ok: false, reason: 'error' };
  return { ok: false, reason: 'empty' };
}

export async function playMusicFromQuery(options: {
  client: any;
  guildId: string;
  voiceChannelId: string;
  textChannelId: string;
  query: string;
  requester: any;
  usePanelMessage?: boolean;
}): Promise<PlayMusicResult> {
  const { client, guildId, voiceChannelId, textChannelId, query, requester, usePanelMessage } =
    options;

  const riffy = client.riffy;
  if (!riffy) return { ok: false, reason: 'no_riffy' };
  if (getConnectedLavalinkNodes(client).length === 0) return { ok: false, reason: 'no_lavalink' };

  const resolved = await resolveMusicQuery(riffy, query, requester);
  if (!resolved.ok) return mapResolveReason(resolved.reason);

  const player = getOrCreateMusicPlayer(client, guildId, voiceChannelId, textChannelId);
  if (!player) return { ok: false, reason: 'no_player' };

  if (usePanelMessage) {
    const panelMessage = await fetchPanelMessage(client, guildId);
    if (panelMessage) player.message = panelMessage;
  }

  player.isAutoplay = false;

  const isAlreadyPlaying = player.playing || player.paused || Boolean(player.current);
  if (isAlreadyPlaying && player.current) {
    await setPlayingVoiceStatus(client, player, player.current);
  } else if (!isAlreadyPlaying) {
    await setIdleVoiceStatus(client, player);
  }

  const result = await enqueueResolvedMusic(player, resolved.resolve, requester);
  if (!result.ok) {
    await setIdleVoiceStatus(client, player);
    player.destroy();
    return mapResolveReason(result.reason);
  }

  if (!player.playing && !player.paused) {
    try {
      await player.play();
    } catch (playErr: any) {
      logger.error(`[Music] player.play failed: ${playErr?.message ?? playErr}`);
      await setIdleVoiceStatus(client, player);
      player.destroy();
      return { ok: false, reason: 'play_failed' };
    }
  }

  if (result.type === 'playlist') {
    return { ok: true, type: 'playlist', count: result.count, title: result.name };
  }

  return { ok: true, type: 'track', title: result.title };
}

export async function playMusicFromMember(
  client: any,
  member: any,
  channelId: string,
  query: string,
  usePanelMessage = false,
): Promise<PlayMusicResult> {
  const voice = assertPlayVoice(member, member.guild, client);
  if (!voice.ok) return { ok: false, reason: voice.reason };

  return playMusicFromQuery({
    client,
    guildId: member.guild.id,
    voiceChannelId: voice.channel.id,
    textChannelId: channelId,
    query,
    requester: member.user ?? member,
    usePanelMessage,
  });
}

export function playErrorText(
  reason: Extract<PlayMusicResult, { ok: false }>['reason'],
) {
  switch (reason) {
    case 'no_voice':
      return `${icons.cross} Join a voice channel first.`;
    case 'wrong_voice':
      return `${icons.cross} I'm already playing in another voice channel. Join that channel to add songs.`;
    case 'no_lavalink':
      return `${icons.cross} Lavalink is not connected.`;
    case 'spotify_api':
      return `${icons.cross} Could not load that Spotify track.`;
    case 'play_failed':
      return `${icons.cross} Failed to start playback.`;
    case 'empty':
      return `${icons.cross} No results found.`;
    default:
      return `${icons.cross} Could not play that track.`;
  }
}
