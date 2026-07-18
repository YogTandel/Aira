import { startPlayerPlayback } from '@/music/playerConnection';
import {
  isSpotifyCollectionUrl,
  rematchSpotifyLoadedTrack,
  resolveSpotifyPlaylistCatalog,
} from '@/music/resolve';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { logger } from '@/utils/logger';

/** Space between rematches so YouTube/WARP is not hammered (avoids MP4 stuck on first tracks). */
const REMATCH_GAP_MS = 900;

export type PlaylistLoadProgress = {
  phase: 'fetching' | 'resolving' | 'queuing' | 'starting';
  current: number;
  total: number;
  name: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Progressive Spotify playlist/album play:
 * 1) Load catalog quickly
 * 2) Rematch + play the first track
 * 3) Rematch remaining tracks one-by-one with spacing into the queue
 */
export async function playSpotifyPlaylistProgressive(options: {
  client: any;
  player: any;
  guildId: string;
  voiceChannelId: string;
  textChannelId: string;
  query: string;
  requester: any;
  alreadyPlaying: boolean;
  onProgress?: (progress: PlaylistLoadProgress) => void | Promise<void>;
}): Promise<
  | { ok: true; type: 'playlist'; count: number; name: string; title: string }
  | { ok: false; reason: 'empty' | 'spotify_playlist' | 'play_failed' }
> {
  const {
    client,
    guildId,
    voiceChannelId,
    textChannelId,
    query,
    requester,
    alreadyPlaying,
    onProgress,
  } = options;
  let player = options.player;
  const riffy = client.riffy;

  if (!riffy || !isSpotifyCollectionUrl(query)) {
    return { ok: false, reason: 'empty' };
  }

  await onProgress?.({ phase: 'fetching', current: 0, total: 0, name: 'Playlist' });

  const catalog = await resolveSpotifyPlaylistCatalog(riffy, query, requester);
  if (!catalog?.tracks?.length) {
    return { ok: false, reason: 'spotify_playlist' };
  }

  const sourceTracks = catalog.tracks as any[];
  const name = String(catalog.playlistInfo?.name ?? 'Playlist');
  const total = sourceTracks.length;

  await onProgress?.({ phase: 'resolving', current: 0, total, name });

  let added = 0;
  let firstTitle = '';

  for (let i = 0; i < sourceTracks.length; i++) {
    const sourceTrack = sourceTracks[i];
    const rematched = await rematchSpotifyLoadedTrack(riffy, sourceTrack, requester, i);
    if (!rematched) {
      await onProgress?.({ phase: 'queuing', current: i + 1, total, name });
      if (i < sourceTracks.length - 1) await sleep(REMATCH_GAP_MS);
      continue;
    }

    rematched.info = rematched.info ?? {};
    rematched.info.requester = requester;
    player.queue.add(rematched);
    added += 1;
    if (!firstTitle) firstTitle = rematched.info?.title ?? name;

    await onProgress?.({ phase: 'queuing', current: i + 1, total, name });

    // Start playback as soon as the first playable track is ready.
    if (added === 1 && !alreadyPlaying && !player.playing && !player.paused) {
      await onProgress?.({ phase: 'starting', current: i + 1, total, name });
      const playback = await startPlayerPlayback(
        client,
        player,
        guildId,
        voiceChannelId,
        textChannelId,
      );
      if (!playback.ok) {
        void setIdleVoiceStatus(client, player);
        return { ok: false, reason: 'play_failed' };
      }
      player = playback.player;
      if (player.current) void setPlayingVoiceStatus(client, player, player.current);
    }

    // Give NodeLink / YouTube breathing room between stream resolves.
    if (i < sourceTracks.length - 1) await sleep(REMATCH_GAP_MS);
  }

  if (!added) {
    void setIdleVoiceStatus(client, player);
    return { ok: false, reason: 'spotify_playlist' };
  }

  logger.info(`[Music] Progressive playlist "${name}" queued ${added}/${total} tracks`);
  return { ok: true, type: 'playlist', count: added, name, title: firstTitle || name };
}
