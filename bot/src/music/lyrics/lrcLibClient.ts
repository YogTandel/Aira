type LrcLibResponse = {
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
};

export async function fetchLyricsFromLrcLib(input: {
  trackName: string;
  artistName: string;
  albumName?: string;
  durationSec?: number;
}): Promise<{ plainLyrics: string | null; syncedLyrics: string | null }> {
  const params = new URLSearchParams({
    track_name: input.trackName,
    artist_name: input.artistName,
    album_name: input.albumName ?? '',
  });

  if (input.durationSec && input.durationSec > 0) {
    params.set('duration', String(input.durationSec));
  }

  const url = `https://lrclib.net/api/get-cached?${params.toString()}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AiraDiscordBot/1.0' },
  });

  if (res.status === 404) {
    return { plainLyrics: null, syncedLyrics: null };
  }

  if (!res.ok) {
    throw new Error(`LRCLIB ${res.status}`);
  }

  const data = (await res.json()) as LrcLibResponse;
  return {
    plainLyrics: data.plainLyrics ?? null,
    syncedLyrics: data.syncedLyrics ?? null,
  };
}
