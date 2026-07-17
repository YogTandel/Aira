import { logger } from '@/utils/logger';
import type { LrcLine } from '@/music/lyrics/parseLrc';

type MusixmatchSyncedLine = {
  time: { minutes: number; seconds: number; ms: number; total?: number };
  text: string;
};

type MusixmatchResponse = {
  success: boolean;
  lyrics?: string;
  syncedLyrics?: MusixmatchSyncedLine[];
  hasTimestamps?: boolean;
  error?: string;
};

type LyricsClientLike = {
  getSynced: (isrc: string) => Promise<MusixmatchResponse>;
  searchSynced: (query: string) => Promise<MusixmatchResponse>;
};

let clientPromise: Promise<LyricsClientLike | null> | null = null;

async function getClient() {
  if (!clientPromise) {
    clientPromise = import('@mjba/lyrics')
      .then((mod) => (mod.lyricsClient as LyricsClientLike) ?? null)
      .catch((err: any) => {
        logger.warn(`[Lyrics] @mjba/lyrics unavailable: ${err?.message ?? err}`);
        return null;
      });
  }
  return clientPromise;
}

// Warm the Musixmatch client at process start so /lyrics isn't waiting on import.
void getClient();

function toLrcLines(synced: MusixmatchSyncedLine[]): LrcLine[] {
  return synced
    .map((lyric) => ({
      timeMs: lyric.time.minutes * 60_000 + lyric.time.seconds * 1000 + lyric.time.ms,
      text: (lyric.text || '...').trim() || '...',
    }))
    .filter((l) => l.text)
    .sort((a, b) => a.timeMs - b.timeMs);
}

/** Soundy Musixmatch fallback via @mjba/lyrics — synced timestamps for live lyrics. */
export async function fetchSyncedFromMusixmatch(input: {
  title: string;
  artist: string;
  isrc?: string | null;
}): Promise<{ plainLyrics: string | null; syncedLines: LrcLine[]; provider: string } | null> {
  const client = await getClient();
  if (!client) return null;

  const title = input.title.trim();
  const artist = input.artist.trim();
  if (!title) return null;

  try {
    const response = input.isrc
      ? await client.getSynced(input.isrc)
      : await client.searchSynced(`${title} ${artist}`.trim());

    if (!response?.success) return null;

    if (response.hasTimestamps && response.syncedLyrics?.length) {
      const syncedLines = toLrcLines(response.syncedLyrics);
      if (!syncedLines.length) return null;

      const plainLyrics =
        response.lyrics?.trim() ||
        response.syncedLyrics.map((l) => l.text).join('\n') ||
        null;

      return { plainLyrics, syncedLines, provider: 'Musixmatch' };
    }

    if (response.lyrics?.trim()) {
      return {
        plainLyrics: response.lyrics.trim(),
        syncedLines: [],
        provider: 'Musixmatch',
      };
    }
  } catch (err: any) {
    logger.warn(`[Lyrics] Musixmatch failed for "${title}": ${err?.message ?? err}`);
  }

  return null;
}
