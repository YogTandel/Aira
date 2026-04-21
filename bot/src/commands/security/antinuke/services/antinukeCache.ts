const actionCache = new Map();
/**
 * structure:
 * guildId:userId:key => { count, timestamp }
 */

export function trackAction(guildId: string, userId: string, key: string) {
  const id = `${guildId}:${userId}:${key}`;
  const now = Date.now();

  const data = actionCache.get(id) || { count: 0, timestamp: now };

  if (now - data.timestamp > 10000) {
    data.count = 0;
    data.timestamp = now;
  }

  data.count++;

  actionCache.set(id, data);

  return data.count;
}
