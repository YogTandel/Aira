const GIPHY_API_KEY = process.env.GIPHY_API_KEY?.trim();

/** Random GIF URL for fun roleplay commands (kill, lick, etc.). */
export async function getRandomGif(searchTerm: string): Promise<string | null> {
  if (!GIPHY_API_KEY) return null;

  try {
    const params = new URLSearchParams({
      api_key: GIPHY_API_KEY,
      q: searchTerm,
      limit: '25',
      rating: 'pg-13',
      lang: 'en',
    });

    const res = await fetch(`https://api.giphy.com/v1/gifs/search?${params}`);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      data?: Array<{ images?: { downsized_medium?: { url?: string }; fixed_height?: { url?: string } } }>;
    };

    const items = data.data ?? [];
    if (!items.length) return null;

    const pick = items[Math.floor(Math.random() * items.length)];
    return (
      pick.images?.downsized_medium?.url ??
      pick.images?.fixed_height?.url ??
      null
    );
  } catch {
    return null;
  }
}

/** @deprecated Tenor API shut down — use getRandomGif with GIPHY_API_KEY */
export const getRandomTenorGif = getRandomGif;
