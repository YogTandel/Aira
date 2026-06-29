/**
 * In-memory AFK cache.
 * Server-scoped entries are keyed as `guildId:userId`.
 * Global-scoped entries are keyed as `userId`.
 */

export interface AfkEntry {
  userId: string;
  guildId: string; // The guild where AFK was set
  scope: 'server' | 'global';
  reason?: string;
  timestamp: number;
}

const cache = new Map<string, AfkEntry>();

/** Set an AFK entry. */
export function setAfk(entry: AfkEntry): void {
  const key = entry.scope === 'global' ? entry.userId : `${entry.guildId}:${entry.userId}`;
  cache.set(key, entry);
}

/** Get a server-scoped AFK entry for a user in a guild. */
export function getServerAfk(guildId: string, userId: string): AfkEntry | undefined {
  return cache.get(`${guildId}:${userId}`);
}

/** Get a global-scoped AFK entry for a user. */
export function getGlobalAfk(userId: string): AfkEntry | undefined {
  const entry = cache.get(userId);
  if (entry?.scope === 'global') return entry;
  return undefined;
}

/**
 * Get any AFK entry for a user.
 * Checks server scope first, then global scope.
 */
export function getAfk(guildId: string, userId: string): AfkEntry | undefined {
  return getServerAfk(guildId, userId) ?? getGlobalAfk(userId);
}

/** Remove all AFK entries for a user (both server and global). */
export function removeAfk(guildId: string, userId: string): boolean {
  const serverRemoved = cache.delete(`${guildId}:${userId}`);
  const globalRemoved = cache.delete(userId);
  return serverRemoved || globalRemoved;
}

/** Check if a user has any AFK entry in a guild. */
export function hasAfk(guildId: string, userId: string): boolean {
  return cache.has(`${guildId}:${userId}`) || cache.has(userId);
}
