export type LrcLine = {
  timeMs: number;
  text: string;
};

export type LyricsPayload = {
  plainLyrics: string | null;
  syncedLines: LrcLine[];
  trackSignature: string;
  provider?: string;
};

const LRC_LINE =
  /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\](.*)/;

export function parseLrc(content: string): LrcLine[] {
  const lines: LrcLine[] = [];

  for (const raw of content.split('\n')) {
    const match = raw.match(LRC_LINE);
    if (!match) continue;

    const minutes = Number(match[1]);
    const seconds = Number(match[2]);
    const fraction = match[3] ? Number(match[3].padEnd(3, '0').slice(0, 3)) : 0;
    const text = match[4]?.trim() ?? '';
    if (!text) continue;

    lines.push({
      timeMs: minutes * 60_000 + seconds * 1000 + fraction,
      text,
    });
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

export function findActiveLineIndex(lines: LrcLine[], positionMs: number) {
  if (!lines.length) return -1;

  let index = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].timeMs <= positionMs) index = i;
    else break;
  }

  return index;
}

/** Soundy-style centered window (default ~10 lines of context). */
export function buildLyricsWindow(lines: LrcLine[], activeIndex: number, totalLines = 11) {
  if (!lines.length) return [];

  if (activeIndex < 0) {
    return lines.slice(0, Math.min(lines.length, totalLines)).map((line) => ({
      ...line,
      active: false,
    }));
  }

  let start = Math.max(0, activeIndex - Math.floor(totalLines / 2));
  if (start + totalLines > lines.length) {
    start = Math.max(0, lines.length - totalLines);
  }
  const end = Math.min(lines.length, start + totalLines);

  return lines.slice(start, end).map((line, i) => ({
    ...line,
    active: start + i === activeIndex,
  }));
}

export function estimateSyncedLines(plainLyrics: string, durationMs: number): LrcLine[] {
  const textLines = plainLyrics
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  if (!textLines.length || durationMs <= 0) return [];

  const step = durationMs / textLines.length;
  return textLines.map((text, index) => ({
    timeMs: Math.round(index * step),
    text,
  }));
}

export function buildTrackSignature(input: {
  title: string;
  artist: string;
  album?: string | null;
  durationMs?: number;
}) {
  const durationSec = input.durationMs ? Math.round(input.durationMs / 1000) : 0;
  return [input.title, input.artist, input.album ?? '', String(durationSec)]
    .join('|')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
