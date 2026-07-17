import { lavalinkNodes } from '@/config/lavalink';
import { logger } from '@/utils/logger';
import type { LrcLine } from '@/music/lyrics/parseLrc';

type NodeLinkLyricsLine = {
  timestamp?: number;
  time?: number;
  startTime?: number;
  duration?: number;
  line?: string;
  text?: string;
};

type NodeLinkLyricsResponse = {
  sourceName?: string;
  source?: string;
  provider?: string;
  type?: string;
  text?: string | null;
  lyrics?: string | null;
  lines?: NodeLinkLyricsLine[];
};

function nodeBaseUrl(node: { host: string; port: number; secure: boolean }) {
  return `${node.secure ? 'https' : 'http'}://${node.host}:${node.port}`;
}

function lineTimeMs(line: NodeLinkLyricsLine) {
  if (typeof line.timestamp === 'number') return line.timestamp;
  if (typeof line.time === 'number') return line.time;
  if (typeof line.startTime === 'number') return line.startTime;
  return 0;
}

function lineText(line: NodeLinkLyricsLine) {
  return String(line.line ?? line.text ?? '').trim();
}

/**
 * NodeLink built-in lyrics: GET /v4/loadlyrics?encodedTrack=...
 * (Lavalink LavaLyrics used /v4/lyrics — incompatible.)
 */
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
    const url = `${nodeBaseUrl(node)}/v4/loadlyrics?encodedTrack=${encodeURIComponent(encoded)}`;
    const res = await fetch(url, {
      headers: { Authorization: node.password },
      signal: AbortSignal.timeout(4_000),
    });

    if (!res.ok) {
      // Expected when NodeLink has no lyrics / source failed — live lyrics falls back to LRCLIB.
      logger.debug(`[Lyrics] NodeLink lyrics HTTP ${res.status}`);
      return null;
    }

    const data = (await res.json()) as NodeLinkLyricsResponse;
    const syncedLines: LrcLine[] = Array.isArray(data.lines)
      ? data.lines
          .map((line) => ({
            timeMs: lineTimeMs(line),
            text: lineText(line) || '...',
          }))
          .filter((l) => l.text)
          .sort((a, b) => a.timeMs - b.timeMs)
      : [];

    const plainLyrics = (data.text ?? data.lyrics)?.trim() || null;
    if (!syncedLines.length && !plainLyrics) return null;

    const provider = String(data.provider ?? data.source ?? data.sourceName ?? 'NodeLink')
      .replace(/^Source:\s*/i, '')
      .trim();

    return { plainLyrics, syncedLines, provider: provider || 'NodeLink' };
  } catch (err: any) {
    logger.debug(`[Lyrics] NodeLink lyrics skipped: ${err?.message ?? err}`);
    return null;
  }
}
