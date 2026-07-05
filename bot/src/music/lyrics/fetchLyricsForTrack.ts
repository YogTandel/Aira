import { cacheGetJson, cacheSet } from '@/lib/cache';
import { fetchLyricsFromLrcLib } from '@/music/lyrics/lrcLibClient';
import { buildTrackSignature, parseLrc, type LyricsPayload } from '@/music/lyrics/parseLrc';
import type { WorkerId } from '@/music/fleet/types';

const LYRICS_TTL_SEC = 86_400;

function lyricsCacheKey(guildId: string, workerId: WorkerId, signature: string) {
  return `aira:lyrics:${guildId}:${workerId}:${signature}`;
}

export async function fetchLyricsForSlot(input: {
  guildId: string;
  workerId: WorkerId;
  title: string;
  artist: string;
  album?: string | null;
  durationMs?: number;
}): Promise<LyricsPayload> {
  const trackSignature = buildTrackSignature({
    title: input.title,
    artist: input.artist,
    album: input.album,
    durationMs: input.durationMs,
  });

  const cacheKey = lyricsCacheKey(input.guildId, input.workerId, trackSignature);
  const cached = await cacheGetJson<LyricsPayload>(cacheKey);
  if (cached) return cached;

  const durationSec = input.durationMs ? Math.round(input.durationMs / 1000) : undefined;
  const remote = await fetchLyricsFromLrcLib({
    trackName: input.title,
    artistName: input.artist,
    albumName: input.album ?? undefined,
    durationSec,
  });

  const payload: LyricsPayload = {
    plainLyrics: remote.plainLyrics,
    syncedLines: remote.syncedLyrics ? parseLrc(remote.syncedLyrics) : [],
    trackSignature,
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
}) {
  try {
    await fetchLyricsForSlot(input);
  } catch {
    // non-blocking
  }
}
