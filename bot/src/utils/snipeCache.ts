/**
 * In-memory cache for deleted messages and recent messages.
 * Stores up to MAX_SNIPES per channel.
 *
 * To handle uncached message deletes (messages sent before bot was ready
 * or that Discord.js didn't cache), we also maintain a message sent cache
 * that captures ALL messages the bot sees via messageCreate.
 */

export interface SnipeData {
  messageId?: string;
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

/**
 * Also keep a snapshot of every message sent (up to MAX_SNIPES per channel)
 * so that when a message is deleted, even if it wasn't in Discord.js's internal
 * cache (partial delete), we still have its content.
 */
const messageSentCache = new Map<string, SnipeData[]>();

export function addSnipe(data: SnipeData): void {
  const arr = cache.get(data.channelId) ?? [];
  arr.unshift(data); // newest first
  if (arr.length > MAX_SNIPES) arr.pop();
  cache.set(data.channelId, arr);
}

/**
 * Called on every messageCreate to cache the message in our sent cache.
 * This way if the message is later deleted without full data, we still
 * have the content.
 */
export function cacheSentMessage(data: SnipeData): void {
  const arr = messageSentCache.get(data.channelId) ?? [];
  arr.unshift(data);
  if (arr.length > MAX_SNIPES) arr.pop();
  messageSentCache.set(data.channelId, arr);
}

/**
 * Copy a message from the sent cache into the snipe (deleted) cache.
 * Called from messageDelete when the deleted message has no author
 * (i.e. it was not cached by Discord.js).
 */
export function promoteSentToSnipe(channelId: string, messageId?: string): SnipeData | null {
  const sent = messageSentCache.get(channelId);
  if (!sent?.length) return null;

  // If messageId is given, try to find it; otherwise use the most recent
  const data = messageId ? (sent.find((s) => s.messageId === messageId) ?? sent[0]) : sent[0];

  if (!data) return null;

  addSnipe(data);
  return data;
}

/**
 * Get snipes for a channel. Index 1 = most recent.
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
  messageSentCache.delete(channelId);
}

export function clearGuild(guildId: string): void {
  for (const [chId] of cache) {
    cache.delete(chId);
    messageSentCache.delete(chId);
  }
}
