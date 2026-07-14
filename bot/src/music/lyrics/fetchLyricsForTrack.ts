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
const SOURCE_TIMEOUT_MS = 4_500;

function lyricsCacheKey(guildId: string, workerId: WorkerId, signature: string) {
  return `aira:lyrics:v3:${guildId}:${workerId}:${signature}`;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promise.catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

type PartialResult = {
  plainLyrics: string | null;
  syncedLines: ReturnType<typeof parseLrc>;
  provider: string;
};

function scoreResult(result: PartialResult | null) {
  if (!result) return -1;
  if (result.syncedLines.length) return 100 + result.syncedLines.length;
  if (result.plainLyrics) return 10;
  return -1;
}

async function raceLyricsSources(input: {
  title: string;
  artist: string;
  album?: string | null;
  durationMs?: number;
  encodedTrack?: string | null;
  isrc?: string | null;
}): Promise<PartialResult | null> {
  const durationSec = input.durationMs ? Math.round(input.durationMs / 1000) : undefined;
  const sources: Array<Promise<PartialResult | null>> = [];

  if (input.encodedTrack) {
    sources.push(
      withTimeout(
        fetchLyricsFromLavalink(input.encodedTrack).then((fromNode) => {
          if (!fromNode) return null;
          return {
            plainLyrics: fromNode.plainLyrics,
            syncedLines: fromNode.syncedLines,
            provider: fromNode.provider,
          };
        }),
        SOURCE_TIMEOUT_MS,
      ),
    );
  }

  sources.push(
    withTimeout(
      fetchLyricsFromLrcLib({
        trackName: input.title,
        artistName: input.artist,
        albumName: input.album ?? undefined,
        durationSec,
      }).then((remote) => {
        const syncedLines = remote.syncedLyrics ? parseLrc(remote.syncedLyrics) : [];
        if (!syncedLines.length && !remote.plainLyrics) return null;
        return {
          plainLyrics: remote.plainLyrics,
          syncedLines,
          provider: 'LRCLIB',
        };
      }),
      SOURCE_TIMEOUT_MS,
    ),
  );

  sources.push(
    withTimeout(
      fetchSyncedFromMusixmatch({
        title: input.title,
        artist: input.artist,
        isrc: input.isrc,
      }).then((mm) => {
        if (!mm) return null;
        return {
          plainLyrics: mm.plainLyrics,
          syncedLines: mm.syncedLines,
          provider: mm.provider,
        };
      }),
      SOURCE_TIMEOUT_MS,
    ),
  );

  // First synced wins immediately; otherwise wait for best plain after all settle.
  return new Promise((resolve) => {
    let pending = sources.length;
    let bestPlain: PartialResult | null = null;
    let done = false;

    const finish = (result: PartialResult | null) => {
      if (done) return;
      done = true;
      resolve(result);
    };

    for (const source of sources) {
      void source.then((result) => {
        if (done) return;

        if (result?.syncedLines.length) {
          finish(result);
          return;
        }

        if (scoreResult(result) > scoreResult(bestPlain)) {
          bestPlain = result;
        }

        pending -= 1;
        if (pending <= 0) finish(bestPlain);
      });
    }

    if (!sources.length) finish(null);
  });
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

  const remote = await raceLyricsSources(input);

  let syncedLines = remote?.syncedLines ?? [];
  let plainLyrics = remote?.plainLyrics ?? null;
  let provider = remote?.provider;

  if (!syncedLines.length && plainLyrics && input.durationMs && input.durationMs > 0) {
    syncedLines = estimateSyncedLines(plainLyrics, input.durationMs);
  }

  const payload: LyricsPayload = {
    plainLyrics,
    syncedLines,
    trackSignature,
    provider,
  };

  void cacheSet(cacheKey, JSON.stringify(payload), LYRICS_TTL_SEC).catch(() => null);

  if (provider) {
    logger.info(`[Lyrics] ${input.title} via ${provider}`);
  }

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
