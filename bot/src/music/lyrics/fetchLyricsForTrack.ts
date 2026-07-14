import { cacheGetJson, cacheSet } from '@/lib/cache';
import { fetchLyricsFromLrcLib } from '@/music/lyrics/lrcLibClient';
import { fetchLyricsFromLavalink } from '@/music/lyrics/lavalinkLyrics';
import { fetchSyncedFromMusixmatch } from '@/music/lyrics/musixmatchClient';
import {
  buildTrackSignature,
  estimateSyncedLines,
  parseLrc,
  type LyricsPayload,
} from '@/music/lyrics/parseLrc';
import type { WorkerId } from '@/music/fleet/types';
import { logger } from '@/utils/logger';

const LYRICS_TTL_SEC = 86_400;

function lyricsCacheKey(guildId: string, workerId: WorkerId, signature: string) {
  return `aira:lyrics:v3:${guildId}:${workerId}:${signature}`;
}

export async function fetchLyricsForSlot(input: {
  guildId: string;
  workerId: WorkerId;
  title: string;
  artist: string;
  album?: string | null;
  durationMs?: number;
  /** Encoded Lavalink track — enables lavaliyrics plugin path (Soundy). */
  encodedTrack?: string | null;
  isrc?: string | null;
}): Promise<LyricsPayload> {
  const trackSignature = buildTrackSignature({
    title: input.title,
    artist: input.artist,
    album: input.album,
    durationMs: input.durationMs,
  });

  const cacheKey = lyricsCacheKey(input.guildId, input.workerId, trackSignature);
  const cached = await cacheGetJson<LyricsPayload>(cacheKey);
  if (cached?.syncedLines?.length || cached?.plainLyrics) return cached;

  const durationSec = input.durationMs ? Math.round(input.durationMs / 1000) : undefined;

  // 1) Soundy path: Lavalink lavaliytics (when we have an encoded track)
  if (input.encodedTrack) {
    const fromNode = await fetchLyricsFromLavalink(input.encodedTrack);
    if (fromNode && (fromNode.syncedLines.length || fromNode.plainLyrics)) {
      let syncedLines = fromNode.syncedLines;
      if (
        !syncedLines.length &&
        fromNode.plainLyrics &&
        input.durationMs &&
        input.durationMs > 0
      ) {
        syncedLines = estimateSyncedLines(fromNode.plainLyrics, input.durationMs);
      }
      const payload: LyricsPayload = {
        plainLyrics: fromNode.plainLyrics,
        syncedLines,
        trackSignature,
        provider: fromNode.provider,
      };
      await cacheSet(cacheKey, JSON.stringify(payload), LYRICS_TTL_SEC);
      logger.info(`[Lyrics] ${input.title} via Lavalink (${fromNode.provider})`);
      return payload;
    }
  }

  // 2) LRCLIB
  const remote = await fetchLyricsFromLrcLib({
    trackName: input.title,
    artistName: input.artist,
    albumName: input.album ?? undefined,
    durationSec,
  });

  let syncedLines = remote.syncedLyrics ? parseLrc(remote.syncedLyrics) : [];
  let plainLyrics = remote.plainLyrics;
  let provider = syncedLines.length || plainLyrics ? 'LRCLIB' : null;

  // 3) Soundy Musixmatch fallback (@mjba/lyrics) when synced still missing
  if (!syncedLines.length) {
    const mm = await fetchSyncedFromMusixmatch({
      title: input.title,
      artist: input.artist,
      isrc: input.isrc,
    });
    if (mm) {
      if (mm.syncedLines.length) syncedLines = mm.syncedLines;
      if (mm.plainLyrics) plainLyrics = mm.plainLyrics;
      provider = mm.provider;
      logger.info(`[Lyrics] ${input.title} via Musixmatch`);
    }
  }

  if (!syncedLines.length && plainLyrics && input.durationMs && input.durationMs > 0) {
    syncedLines = estimateSyncedLines(plainLyrics, input.durationMs);
  }

  const payload: LyricsPayload = {
    plainLyrics,
    syncedLines,
    trackSignature,
    provider: provider ?? undefined,
  };

  await cacheSet(cacheKey, JSON.stringify(payload), LYRICS_TTL_SEC);
  return payload;
}

export async function prefetchLyricsForSlot(input: {
  guildId: string;
  workerId: WorkerId;
  title: string;
  artist: string;
  album?: string | null;
  durationMs?: number;
  encodedTrack?: string | null;
  isrc?: string | null;
}) {
  try {
    await fetchLyricsForSlot(input);
  } catch {
    // non-blocking
  }
}
