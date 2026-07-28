import { startPlayerPlayback } from '@/music/playerConnection';
import {
  PLAYLIST_MAX_TRACKS,
  isSpotifyCollectionUrl,
  rematchSpotifyLoadedTrack,
  resolveSpotifyPlaylistCatalog,
  resolveSpotifyTrackForPlaylist,
} from '@/music/resolve';
import {
  clearPlaylistFilling,
  markPlaylistFilling,
} from '@/music/playlistFillGuard';
import { fetchSpotifyCollectionCatalog } from '@/music/spotifyApi';
import { getPlayer } from '@/music/utils';
import { setIdleVoiceStatus, setPlayingVoiceStatus } from '@/music/voiceChannelStatus';
import { logger } from '@/utils/logger';

/** Space between rematches so NodeLink/YouTube are not hammered mid-playback. */
const REMATCH_GAP_MS = 4_000;
/** Fully resolve these before starting playback (prevents first-track MP4 stuck). */
const PRELOAD_COUNT = 5;
/**
 * Keep at most this many already-resolved tracks sitting in the queue ahead of
 * what's playing. Background rematch pauses when the buffer is full so NodeLink
 * search doesn't contend with audio after songs 3–4 of a long playlist.
 */
const QUEUE_AHEAD_TARGET = 3;

export type PlaylistLoadProgress = {
  phase: 'fetching' | 'resolving' | 'queuing' | 'starting';
  current: number;
  total: number;
  name: string;
};

type PlaylistTrackRef = { url: string; title?: string; artist?: string };

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadPlaylistTrackRefs(
  riffy: any,
  query: string,
  requester: any,
): Promise<{ name: string; tracks: PlaylistTrackRef[] } | null> {
  // Prefer Spotify Web API — reliable track IDs without NodeLink catalog quirks.
  const apiCatalog = await fetchSpotifyCollectionCatalog(query, PLAYLIST_MAX_TRACKS);
  if (apiCatalog?.tracks?.length) {
    const tracks = apiCatalog.tracks.slice(0, PLAYLIST_MAX_TRACKS);
    logger.info(
      `[Music] Playlist catalog via Spotify API: "${apiCatalog.name}" (${tracks.length}/${apiCatalog.tracks.length})`,
    );
    return {
      name: apiCatalog.name,
      tracks: tracks.map((t) => ({
        url: t.url,
        title: t.title,
        artist: t.artist,
      })),
    };
  }

  const nodeCatalog = await resolveSpotifyPlaylistCatalog(riffy, query, requester);
  if (!nodeCatalog?.tracks?.length) return null;

  const name = String(nodeCatalog.playlistInfo?.name ?? 'Playlist');
  const tracks: PlaylistTrackRef[] = [];
  for (const track of (nodeCatalog.tracks as any[]).slice(0, PLAYLIST_MAX_TRACKS)) {
    const uri = String(track?.info?.uri ?? '');
    const id =
      track?.info?.sourceName === 'spotify' && track?.info?.identifier
        ? String(track.info.identifier)
        : null;
    const url = uri.includes('spotify.com/track')
      ? uri
      : id
        ? `https://open.spotify.com/track/${id}`
        : uri;
    if (!url) continue;
    tracks.push({
      url,
      title: track?.info?.title,
      artist: track?.info?.author,
    });
  }

  if (!tracks.length) return null;
  logger.info(`[Music] Playlist catalog via NodeLink: "${name}" (${tracks.length})`);
  return { name, tracks };
}

async function resolveOnePlaylistTrack(
  riffy: any,
  ref: PlaylistTrackRef,
  requester: any,
  index: number,
) {
  try {
    const resolved = await resolveSpotifyTrackForPlaylist(riffy, ref.url, requester);
    const pick = resolved?.tracks?.[0];
    if (pick) return pick;

    // Fallback: treat as NodeLink-loaded track shape for rematch helper
    return rematchSpotifyLoadedTrack(
      riffy,
      {
        info: {
          title: ref.title,
          author: ref.artist,
          uri: ref.url,
          sourceName: 'spotify',
          identifier: ref.url.match(/track\/([A-Za-z0-9]{22})/i)?.[1],
        },
      },
      requester,
      index,
    );
  } catch (err: any) {
    logger.warn(
      `[Music] Playlist resolve failed (#${index + 1} ${ref.title ?? ref.url}): ${err?.message ?? err}`,
    );
    return null;
  }
}

/**
 * Progressive Spotify playlist/album play:
 * 1) Load catalog (Spotify API → NodeLink fallback)
 * 2) Preload first N tracks with spacing BEFORE play
 * 3) Start playback
 * 4) Background-fill the rest (does not block the play reply)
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

  const catalog = await loadPlaylistTrackRefs(riffy, query, requester);
  if (!catalog?.tracks?.length) {
    return { ok: false, reason: 'spotify_playlist' };
  }

  const { name, tracks: sourceTracks } = catalog;
  const total = sourceTracks.length;
  await onProgress?.({ phase: 'resolving', current: 0, total, name });

  let added = 0;
  let firstTitle = '';
  let started = alreadyPlaying;

  const enqueue = (track: any) => {
    track.info = track.info ?? {};
    track.info.requester = requester;
    player.queue.add(track);
    added += 1;
    if (!firstTitle) firstTitle = track.info?.title ?? name;
  };

  // --- Phase 1: preload first tracks before hitting play ---
  let cursor = 0;
  while (cursor < sourceTracks.length && added < PRELOAD_COUNT) {
    const ref = sourceTracks[cursor]!;
    const rematched = await resolveOnePlaylistTrack(riffy, ref, requester, cursor);
    cursor += 1;

    if (rematched) {
      enqueue(rematched);
      await onProgress?.({ phase: 'queuing', current: cursor, total, name });
    } else {
      await onProgress?.({ phase: 'resolving', current: cursor, total, name });
    }

    if (cursor < sourceTracks.length) await sleep(REMATCH_GAP_MS);
  }

  if (!added) {
    void setIdleVoiceStatus(client, player);
    return { ok: false, reason: 'spotify_playlist' };
  }

  // --- Phase 2: start playback only after preload is ready ---
  if (!started && !player.playing && !player.paused) {
    await onProgress?.({ phase: 'starting', current: cursor, total, name });
    // Brief settle so NodeLink isn't resolving the next track at the same instant.
    await sleep(400);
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
    started = true;
    if (player.current) void setPlayingVoiceStatus(client, player, player.current);
  }

  // --- Phase 3: background-fill remaining tracks (non-blocking) ---
  const remaining = sourceTracks.slice(cursor);
  if (remaining.length) {
    markPlaylistFilling(guildId);
    void fillPlaylistQueueBackground({
      client,
      guildId,
      voiceChannelId,
      textChannelId,
      riffy,
      requester,
      name,
      total,
      startIndex: cursor,
      remaining,
      onProgress,
    }).finally(() => {
      clearPlaylistFilling(guildId);
      const p = getPlayer(client, guildId);
      if (p && !p.playing && !p.paused && (p.queue?.length ?? 0) === 0) {
        void import('@/music/leaveTimeouts').then(({ ensureQueueEndLeave, destroyIfStillIdle }) => {
          ensureQueueEndLeave(guildId, () => destroyIfStillIdle(client, guildId));
        });
      }
    });
  }

  logger.info(
    `[Music] Progressive playlist "${name}" started with ${added}/${total} preloaded (filling ${remaining.length} in background)`,
  );

  return {
    ok: true,
    type: 'playlist',
    // Report full catalog size so the user knows the playlist is loading in.
    count: total,
    name,
    title: firstTitle || name,
  };
}

async function fillPlaylistQueueBackground(options: {
  client: any;
  guildId: string;
  voiceChannelId: string;
  textChannelId: string;
  riffy: any;
  requester: any;
  name: string;
  total: number;
  startIndex: number;
  remaining: PlaylistTrackRef[];
  onProgress?: (progress: PlaylistLoadProgress) => void | Promise<void>;
}) {
  const {
    client,
    guildId,
    voiceChannelId,
    textChannelId,
    riffy,
    requester,
    name,
    total,
    startIndex,
    remaining,
    onProgress,
  } = options;

  let filled = 0;
  for (let i = 0; i < remaining.length; i++) {
    // Pause rematch while the live queue already has enough buffer — continuous
    // Spotify→YouTube rematch during songs 1–4 was contending with NodeLink audio.
    while (true) {
      const live = getPlayer(client, guildId);
      if (!live?.connected) {
        logger.warn(`[Music] Background playlist fill stopped — player gone (${name})`);
        return;
      }
      if ((live.queue?.length ?? 0) < QUEUE_AHEAD_TARGET) break;
      await sleep(REMATCH_GAP_MS);
    }

    const player = getPlayer(client, guildId);
    if (!player?.connected) {
      logger.warn(`[Music] Background playlist fill stopped — player gone (${name})`);
      return;
    }

    const absoluteIndex = startIndex + i;
    const rematched = await resolveOnePlaylistTrack(
      riffy,
      remaining[i]!,
      requester,
      absoluteIndex,
    );

    if (rematched) {
      rematched.info = rematched.info ?? {};
      rematched.info.requester = requester;
      try {
        const wasIdle =
          !player.playing && !player.paused && (player.queue?.length ?? 0) === 0 && !player.current;
        player.queue.add(rematched);
        filled += 1;

        // Queue drained mid-fill (failed tracks / short preload) — resume playback.
        if (wasIdle || (!player.playing && !player.paused && !player.current)) {
          const playback = await startPlayerPlayback(
            client,
            player,
            guildId,
            voiceChannelId || player.voiceChannel,
            textChannelId || player.textChannel,
          );
          if (playback.ok && playback.player.current) {
            void setPlayingVoiceStatus(client, playback.player, playback.player.current);
          }
        }
      } catch (err: any) {
        logger.warn(`[Music] Background enqueue failed: ${err?.message ?? err}`);
        return;
      }
    }

    try {
      await onProgress?.({
        phase: 'queuing',
        current: absoluteIndex + 1,
        total,
        name,
      });
    } catch {
      // ignore progress UI errors in background fill
    }

    if (i < remaining.length - 1) await sleep(REMATCH_GAP_MS);
  }

  logger.info(`[Music] Background playlist fill done for "${name}" (+${filled}/${remaining.length})`);
}
