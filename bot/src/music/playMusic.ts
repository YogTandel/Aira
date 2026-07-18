import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { fleetPlay, fleetPlayErrorText } from '@/music/fleet/router';
import { publishManagerFleetState } from '@/music/fleet/managerFleetControl';
import { tryFleetPlayVoice } from '@/music/fleet/commandBridge';
import { getConnectedLavalinkNodes } from '@/music/riffyClient';
import {
  enqueueResolvedMusic,
  extractMusicUrls,
  isSpotifyCollectionUrl,
  normalizeMusicQuery,
  canonicalMusicUrl,
  resolveAllMusicQueries,
  resolveMusicQuery,
} from '@/music/resolve';
import { playSpotifyPlaylistProgressive } from '@/music/playlistProgressive';
import type { PlaylistLoadProgress } from '@/music/playlistProgressive';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { getDisplayLengthMs, getEnrichedTrackInfo } from '@/music/spotifyApi';
import { safeDiscordMediaUrl } from '@/music/albumArt';
import {
  assertPlayVoice,
  getOrCreateMusicPlayer,
  getPlayer,
} from '@/music/utils';
import { fetchPanelMessage, syncPanelPlaying } from '@/music/panel';
import {
  getMusicPanel,
  getMusicSettings,
  hasMusicPanel,
  isFleetMusicPanel,
} from '@/music/db/musicDb';
import { startPlayerPlayback } from '@/music/playerConnection';
import { waitForMusicBoot } from '@/music/recovery';
import { logger } from '@/utils/logger';

import type { WorkerId } from '@/music/fleet/types';

export type PlayMusicResult =
  | {
      ok: true;
      title?: string;
      count?: number;
      type: 'track' | 'playlist';
      workerId?: WorkerId;
      /** True when a track was already playing/paused — only enqueue, don't show a new now-playing card. */
      queued?: boolean;
      uri?: string;
      artworkUrl?: string;
      durationMs?: number;
      queuePosition?: number;
    }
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
        | 'spotify_playlist'
        | 'error'
        | 'play_failed'
        | 'music_booting'
        | 'all_busy'
        | 'no_workers'
        | 'timeout';
    };

function mapResolveReason(reason: string): PlayMusicResult {
  if (reason === 'spotify_api') return { ok: false, reason: 'spotify_api' };
  if (reason === 'spotify_playlist') return { ok: false, reason: 'spotify_playlist' };
  if (reason === 'error') return { ok: false, reason: 'error' };
  return { ok: false, reason: 'empty' };
}

function extractQueuedTrackMeta(player: any) {
  const queue = player?.queue;
  if (!queue?.length) return null;

  const track = typeof queue.at === 'function' ? queue.at(-1) : queue[queue.length - 1];
  if (!track) return null;

  const info = getEnrichedTrackInfo(track);
  return {
    title: info.title ?? track.info?.title ?? 'Unknown',
    uri: track.info?.uri ?? '',
    artworkUrl: safeDiscordMediaUrl(info.thumbnail ?? track.info?.artworkUrl ?? track.info?.thumbnail),
    durationMs: getDisplayLengthMs(track),
    queuePosition: queue.length,
  };
}

export async function playMusicFromQuery(options: {
  client: any;
  guildId: string;
  voiceChannelId: string;
  textChannelId: string;
  query: string;
  requester: any;
  useTextMessage?: boolean;
  onPlaylistProgress?: (progress: PlaylistLoadProgress) => void | Promise<void>;
}): Promise<PlayMusicResult> {
  const {
    client,
    guildId,
    voiceChannelId,
    textChannelId,
    query,
    requester,
    useTextMessage,
    onPlaylistProgress,
  } = options;

  const riffy = client.riffy;
  if (!riffy) return { ok: false, reason: 'no_riffy' };

  if (!(await waitForMusicBoot(client, 15_000))) {
    return { ok: false, reason: 'music_booting' };
  }

  if (getConnectedLavalinkNodes(client).length === 0) return { ok: false, reason: 'no_lavalink' };

  let activePlayer = getOrCreateMusicPlayer(client, guildId, voiceChannelId, textChannelId);
  if (!activePlayer) return { ok: false, reason: 'no_player' };

  const panelTask = useTextMessage ? fetchPanelMessage(client, guildId) : Promise.resolve(null);
  const panelMessage = await panelTask;
  if (panelMessage) activePlayer.message = panelMessage;

  const normalizedQuery = canonicalMusicUrl(normalizeMusicQuery(query));
  const multiUrls = extractMusicUrls(query);
  const isAlreadyPlaying =
    activePlayer.playing || activePlayer.paused || Boolean(activePlayer.current);

  // Spotify playlists/albums: progressive rematch with spacing + loader updates.
  if (multiUrls.length <= 1 && isSpotifyCollectionUrl(normalizedQuery)) {
    if (isAlreadyPlaying && activePlayer.current) {
      void setPlayingVoiceStatus(client, activePlayer, activePlayer.current);
    } else if (!isAlreadyPlaying) {
      void setIdleVoiceStatus(client, activePlayer);
    }

    const progressive = await playSpotifyPlaylistProgressive({
      client,
      player: activePlayer,
      guildId,
      voiceChannelId,
      textChannelId,
      query: normalizedQuery,
      requester,
      alreadyPlaying: isAlreadyPlaying,
      onProgress: onPlaylistProgress,
    });

    if (!progressive.ok) {
      if (!isAlreadyPlaying) {
        void setIdleVoiceStatus(client, activePlayer);
        try {
          activePlayer.destroy();
        } catch {
          // ignore
        }
      }
      return { ok: false, reason: progressive.reason };
    }

    return {
      ok: true,
      type: 'playlist',
      count: progressive.count,
      title: progressive.name,
      queued: isAlreadyPlaying,
    };
  }

  const resolveTask =
    multiUrls.length > 1
      ? resolveAllMusicQueries(riffy, query, requester)
      : resolveMusicQuery(riffy, query, requester).then((result) => [result]);

  const resolutions = await resolveTask;

  const successes = resolutions.filter((r) => r.ok);

  if (!successes.length) {
    const failed = resolutions.find((r) => !r.ok);
    return mapResolveReason(failed?.reason ?? 'empty');
  }

  // Do not reset autoplay — Soundy persists enabledAutoplay across /play.

  if (isAlreadyPlaying && activePlayer.current) {
    void setPlayingVoiceStatus(client, activePlayer, activePlayer.current);
  } else if (!isAlreadyPlaying) {
    void setIdleVoiceStatus(client, activePlayer);
  }

  let totalAdded = 0;
  let firstTrackTitle = '';

  for (const resolved of successes) {
    const enqueueResult = await enqueueResolvedMusic(activePlayer, resolved.resolve, requester);
    if (!enqueueResult.ok) continue;

    if (enqueueResult.type === 'playlist') {
      totalAdded += enqueueResult.count;
    } else {
      totalAdded += 1;
      if (!firstTrackTitle) firstTrackTitle = enqueueResult.title;
    }
  }

  if (!totalAdded) {
    void setIdleVoiceStatus(client, activePlayer);
    activePlayer.destroy();
    return { ok: false, reason: 'empty' };
  }

  if (!activePlayer.playing && !activePlayer.paused) {
    const playback = await startPlayerPlayback(
      client,
      activePlayer,
      guildId,
      voiceChannelId,
      textChannelId,
    );

    if (!playback.ok) {
      logger.error('[Music] player.play failed: voice connection not ready');
      void setIdleVoiceStatus(client, activePlayer);
      return { ok: false, reason: 'play_failed' };
    }

    activePlayer = playback.player;
  }

  if (totalAdded > 1) {
    const queuedMeta = isAlreadyPlaying ? extractQueuedTrackMeta(activePlayer) : null;
    return {
      ok: true,
      type: 'playlist',
      count: totalAdded,
      title: multiUrls.length > 1 ? 'your links' : firstTrackTitle,
      queued: isAlreadyPlaying,
      ...(queuedMeta ?? {}),
    };
  }

  const queuedMeta = isAlreadyPlaying ? extractQueuedTrackMeta(activePlayer) : null;

  return {
    ok: true,
    type: 'track',
    title: firstTrackTitle || queuedMeta?.title || 'Unknown',
    queued: isAlreadyPlaying,
    ...(queuedMeta ?? {}),
  };
}

export async function playMusicFromMember(
  client: any,
  member: any,
  channelId: string,
  query: string,
  useTextMessage = false,
  onPlaylistProgress?: (progress: PlaylistLoadProgress) => void | Promise<void>,
): Promise<PlayMusicResult> {
  if (isManagerBot() && isFleetMode()) {
    const settings = await getMusicSettings(member.guild.id);

    // Standard /music setup (non-fleet panel): always play on Main Aira locally.
    // Routing to workers skips manager trackStart → setup card stays gray / idle art.
    if (!isFleetMusicPanel(settings)) {
      const voice = assertPlayVoice(member, member.guild, client);
      if (!voice.ok) return { ok: false, reason: voice.reason };

      const { tryClaimWorker, clearWorkerBusy } = await import('@/music/fleet/state');
      const claimed = await tryClaimWorker('0', member.guild.id, voice.channel.id);
      if (!claimed) {
        return { ok: false, reason: 'all_busy' };
      }

      const panel = hasMusicPanel(settings) ? await getMusicPanel(member.guild.id) : null;
      const textChannelId = panel?.channelId ?? channelId;

      const local = await playMusicFromQuery({
        client,
        guildId: member.guild.id,
        voiceChannelId: voice.channel.id,
        textChannelId,
        query,
        requester: member.user ?? member,
        useTextMessage: Boolean(panel) || useTextMessage,
        onPlaylistProgress,
      });

      if (!local.ok) {
        await clearWorkerBusy('0', member.guild.id);
        return local;
      }

      // Ensure the setup card flips off idle art even if trackStart races fleet publishes.
      const refreshStandardPanel = () => {
        const player = getPlayer(client, member.guild.id);
        if (!player?.current) return false;
        void syncPanelPlaying(player, client, player.current).catch(() => null);
        return true;
      };
      if (!refreshStandardPanel()) {
        setTimeout(() => refreshStandardPanel(), 400);
        setTimeout(() => refreshStandardPanel(), 1_200);
        setTimeout(() => refreshStandardPanel(), 2_500);
      }

      // Delay Redis publish until track is loaded so idle/null-title slots don't race.
      if (getPlayer(client, member.guild.id)?.current) {
        void publishManagerFleetState(client, member.guild.id);
      } else {
        setTimeout(() => void publishManagerFleetState(client, member.guild.id), 800);
      }

      return { ...local, workerId: '0' as const };
    }

    const voice = await tryFleetPlayVoice(member, member.guild);
    if (!voice?.ok) {
      const reason =
        voice?.reason === 'no_voice'
          ? 'no_voice'
          : voice?.reason === 'all_busy'
            ? 'all_busy'
            : 'no_workers';
      return { ok: false, reason: reason as any };
    }

    if (voice.workerId === '0') {
      const panel = hasMusicPanel(settings) ? await getMusicPanel(member.guild.id) : null;
      const textChannelId = panel?.channelId ?? channelId;

      const local = await playMusicFromQuery({
        client,
        guildId: member.guild.id,
        voiceChannelId: voice.channel.id,
        textChannelId,
        query,
        requester: member.user ?? member,
        useTextMessage: isFleetMusicPanel(settings) || Boolean(panel),
        onPlaylistProgress,
      });
      if (!local.ok) {
        const { clearWorkerBusy } = await import('@/music/fleet/state');
        await clearWorkerBusy('0', member.guild.id);
        return local;
      }
      void publishManagerFleetState(client, member.guild.id);
      return { ...local, workerId: '0' as const };
    }

    const result = await fleetPlay({
      guildId: member.guild.id,
      voiceChannelId: voice.channel.id,
      textChannelId: channelId,
      query,
      requesterId: member.user?.id ?? member.id,
      guild: member.guild,
      client,
      workerId: voice.workerId,
    });

    if (!result.ok) return result;
    return {
      ok: true,
      type: result.type,
      title: result.title,
      count: result.count,
      workerId: result.workerId,
      queued: result.queued,
      uri: result.uri,
      artworkUrl: result.artworkUrl,
      durationMs: result.durationMs,
      queuePosition: result.queuePosition,
    };
  }

  const voice = assertPlayVoice(member, member.guild, client);
  if (!voice.ok) return { ok: false, reason: voice.reason };

  return playMusicFromQuery({
    client,
    guildId: member.guild.id,
    voiceChannelId: voice.channel.id,
    textChannelId: channelId,
    query,
    requester: member.user ?? member,
    useTextMessage,
    onPlaylistProgress,
  });
}

export function playErrorText(
  reason: Extract<PlayMusicResult, { ok: false }>['reason'],
) {
  if (reason === 'all_busy' || reason === 'no_workers' || reason === 'timeout') {
    return fleetPlayErrorText(reason);
  }

  if (reason === 'no_lavalink' && isManagerBot() && isFleetMode()) {
    return `${icons.cross} Audio node is not connected. Check that aira-nodelink and the manager bot are running.`;
  }

  switch (reason) {
    case 'no_voice':
      return `${icons.cross} Join a voice channel first.`;
    case 'wrong_voice':
      return `${icons.cross} I'm already playing in another voice channel. Join that channel to add songs.`;
    case 'no_lavalink':
      return `${icons.cross} Audio node is not connected.`;
    case 'music_booting':
      return `${icons.cross} Music is still starting after a restart. Try again in a few seconds.`;
    case 'spotify_api':
      return `${icons.cross} Could not load that Spotify track. Try the **song name**, or check WARP/YouTube (\`docker compose --profile warp ps\`).`;
    case 'spotify_playlist':
      return `${icons.cross} Could not load that Spotify playlist/album. Check Spotify credentials on NodeLink, or try again.`;
    case 'play_failed':
      return `${icons.cross} Failed to connect to voice. Try \`/leave\` then play again.`;
    case 'empty':
      return `${icons.cross} No results found.`;
    default:
      return `${icons.cross} Could not play that track.`;
  }
}
