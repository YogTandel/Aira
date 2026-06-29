/**
 * Shared pending session store for commands that need multi-step confirmation.
 * Keyed by `guildId:userId` so the lookup always matches the clicking user
 * regardless of how the consuming module was loaded.
 *
 * IMPORTANT: This must live in a shared utility module so that ESM imports
 * and `require()`-loaded command modules see the **same** Map instance.
 */

export interface PendingAfkEntry {
  guildId: string;
  reason?: string;
  userId: string;
}

const store = new Map<string, PendingAfkEntry>();

function pendingKey(guildId: string, userId: string): string {
  return `${guildId}:${userId}`;
}

/** Store a pending AFK session. */
export function setPendingAfk(guildId: string, userId: string, entry: PendingAfkEntry): void {
  store.set(pendingKey(guildId, userId), entry);
}

/** Get and delete a pending AFK session (consumes it). */
export function consumePendingAfk(guildId: string, userId: string): PendingAfkEntry | undefined {
  const key = pendingKey(guildId, userId);
  const entry = store.get(key);
  if (entry) store.delete(key);
  return entry;
}

/** Peek at a pending AFK session without consuming it. */
export function getPendingAfk(guildId: string, userId: string): PendingAfkEntry | undefined {
  return store.get(pendingKey(guildId, userId));
}

/** Delete a pending AFK session. */
export function deletePendingAfk(guildId: string, userId: string): boolean {
  return store.delete(pendingKey(guildId, userId));
}
