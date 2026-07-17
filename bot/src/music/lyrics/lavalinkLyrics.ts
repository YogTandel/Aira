import { lavalinkNodes } from '@/config/lavalink';
import { logger } from '@/utils/logger';
import type { LrcLine } from '@/music/lyrics/parseLrc';

type LavalinkLyricsLine = {
  timestamp?: number;
  line?: string;
};

type LavalinkLyricsResponse = {
  sourceName?: string;
  provider?: string;
  text?: string | null;
  lines?: LavalinkLyricsLine[];
};

function nodeBaseUrl(node: { host: string; port: number; secure: boolean }) {
  return `${node.secure ? 'https' : 'http'}://${node.host}:${node.port}`;
}

/** Soundy-style: GET /v4/lyrics for encoded track (needs lavalyrics plugin). */
export async function fetchLyricsFromLavalink(encodedTrack: string): Promise<{
  plainLyrics: string | null;
  syncedLines: LrcLine[];
  provider: string;
} | null> {
  const encoded = encodedTrack?.trim();
  if (!encoded) return null;

  const node = lavalinkNodes[0];
  if (!node) return null;

  try {
    const url = `${nodeBaseUrl(node)}/v4/lyrics?track=${encodeURIComponent(encoded)}&skipTrackSource=true`;
    const res = await fetch(url, {
      headers: { Authorization: node.password },
      signal: AbortSignal.timeout(4_000),
    });

    if (!res.ok) {
      if (res.status !== 404) {
        logger.warn(`[Lyrics] Lavalink lyrics HTTP ${res.status}`);
      }
      return null;
    }

    const data = (await res.json()) as LavalinkLyricsResponse;
    const syncedLines: LrcLine[] = Array.isArray(data.lines)
      ? data.lines
          .map((line) => ({
            timeMs: typeof line.timestamp === 'number' ? line.timestamp : 0,
            text: String(line.line ?? '').trim() || '...',
          }))
          .filter((l) => l.text)
          .sort((a, b) => a.timeMs - b.timeMs)
      : [];

    const plainLyrics = data.text?.trim() || null;
    if (!syncedLines.length && !plainLyrics) return null;

    const provider = String(data.provider ?? data.sourceName ?? 'Lavalink')
      .replace(/^Source:\s*/i, '')
      .trim();

    return { plainLyrics, syncedLines, provider: provider || 'Lavalink' };
  } catch (err: any) {
    logger.warn(`[Lyrics] Lavalink lyrics failed: ${err?.message ?? err}`);
    return null;
  }
}
