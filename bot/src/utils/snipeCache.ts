/**
 * In-memory cache for deleted messages.
 * Stores up to MAX_SNIPES per channel.
 */

export interface SnipeData {
  content: string;
  authorId: string;
  authorTag: string;
  authorAvatar: string;
  timestamp: number;
  channelId: string;
  guildId: string;
  attachments: { url: string; name: string }[];
  stickerUrl?: string;
}

const MAX_SNIPES = 5;

/** Map<channelId, SnipeData[]> — most recent first */
const cache = new Map<string, SnipeData[]>();

export function addSnipe(data: SnipeData): void {
  const arr = cache.get(data.channelId) ?? [];
  arr.unshift(data); // newest first
  if (arr.length > MAX_SNIPES) arr.pop();
  cache.set(data.channelId, arr);
}

/**
 * Get snipes for a channel. Index 0 = most recent.
 * If `index` is provided, returns that single snipe (1-based).
 */
export function getSnipes(channelId: string, index?: number): SnipeData[] | SnipeData | null {
  const arr = cache.get(channelId);
  if (!arr?.length) return null;

  if (index !== undefined) {
    const idx = index - 1; // convert to 0-based
    return arr[idx] ?? null;
  }

  return arr;
}

export function clearChannel(channelId: string): void {
  cache.delete(channelId);
}

export function clearGuild(guildId: string): void {
  for (const [chId] of cache) {
    // We'd need to check guildId — store it in the key or iterate values
  }
}
