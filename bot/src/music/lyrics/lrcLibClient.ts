type LrcLibRecord = {
  id?: number;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
};

const INVALID_ALBUM = /^(youtube|spotify|soundcloud|bandcamp|http|unknown|local)$/i;

function cleanAlbum(album?: string | null) {
  const value = album?.trim() ?? '';
  if (!value || INVALID_ALBUM.test(value)) return '';
  return value;
}

function durationScore(expectedSec: number | undefined, actualSec: number | undefined) {
  if (!expectedSec || !actualSec) return 0;
  const diff = Math.abs(expectedSec - actualSec);
  if (diff <= 3) return 30;
  if (diff <= 8) return 20;
  if (diff <= 15) return 10;
  if (diff <= 30) return 5;
  return 0;
}

function pickBestRecord(records: LrcLibRecord[], durationSec?: number) {
  let best: LrcLibRecord | null = null;
  let bestScore = -1;

  for (const record of records) {
    const hasSynced = Boolean(record.syncedLyrics?.trim());
    const hasPlain = Boolean(record.plainLyrics?.trim());
    if (!hasSynced && !hasPlain) continue;

    let score = hasSynced ? 100 : 10;
    score += durationScore(durationSec, record.duration);
    if (hasPlain) score += 2;

    if (score > bestScore) {
      bestScore = score;
      best = record;
    }
  }

  return best;
}

async function requestLrcLib(url: string) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AiraDiscordBot/1.0 (https://github.com/YogTandel/Aira)' },
    signal: AbortSignal.timeout(12_000),
  });

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`LRCLIB ${res.status}`);

  return (await res.json()) as LrcLibRecord | LrcLibRecord[];
}

async function fetchByGet(input: {
  trackName: string;
  artistName: string;
  albumName?: string;
  durationSec?: number;
}) {
  const params = new URLSearchParams({
    track_name: input.trackName,
    artist_name: input.artistName,
    album_name: input.albumName ?? '',
  });

  if (input.durationSec && input.durationSec > 0) {
    params.set('duration', String(input.durationSec));
  }

  const data = await requestLrcLib(`https://lrclib.net/api/get?${params.toString()}`);
  return data && !Array.isArray(data) ? data : null;
}

async function fetchBySearch(input: {
  trackName: string;
  artistName?: string;
  albumName?: string;
}) {
  const params = new URLSearchParams({ track_name: input.trackName });
  if (input.artistName?.trim()) params.set('artist_name', input.artistName.trim());
  if (input.albumName?.trim()) params.set('album_name', input.albumName.trim());

  const data = await requestLrcLib(`https://lrclib.net/api/search?${params.toString()}`);
  if (!data) return null;
  return Array.isArray(data) ? data : [data];
}

export async function fetchLyricsFromLrcLib(input: {
  trackName: string;
  artistName: string;
  albumName?: string;
  durationSec?: number;
}): Promise<{ plainLyrics: string | null; syncedLyrics: string | null }> {
  const trackName = input.trackName.trim();
  const artistName = input.artistName.trim() || 'Unknown';
  const albumName = cleanAlbum(input.albumName);
  const durationSec = input.durationSec && input.durationSec > 0 ? input.durationSec : undefined;

  const attempts: Array<() => Promise<LrcLibRecord | null>> = [
    () => fetchByGet({ trackName, artistName, albumName, durationSec }),
    () => fetchByGet({ trackName, artistName, albumName: '', durationSec }),
    () => fetchByGet({ trackName, artistName, albumName: '', durationSec: undefined }),
    async () => {
      const results = await fetchBySearch({ trackName, artistName, albumName });
      return results ? pickBestRecord(results, durationSec) : null;
    },
    async () => {
      const results = await fetchBySearch({ trackName, artistName: '' });
      return results ? pickBestRecord(results, durationSec) : null;
    },
    async () => {
      const results = await fetchBySearch({ trackName });
      return results ? pickBestRecord(results, durationSec) : null;
    },
  ];

  for (const attempt of attempts) {
    try {
      const record = await attempt();
      if (!record) continue;

      const plainLyrics = record.plainLyrics?.trim() || null;
      const syncedLyrics = record.syncedLyrics?.trim() || null;
      if (plainLyrics || syncedLyrics) {
        return { plainLyrics, syncedLyrics };
      }
    } catch {
      // try next strategy
    }
  }

  return { plainLyrics: null, syncedLyrics: null };
}
