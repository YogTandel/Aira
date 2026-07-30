/** Per-user last image output for chaining (`image blur` → `image deepfry`). */
const cache = new Map<string, { buffer: Buffer; at: number }>();

const TTL_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 500;

function prune() {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now - entry.at > TTL_MS) cache.delete(key);
  }
  if (cache.size <= MAX_ENTRIES) return;
  const oldest = [...cache.entries()].sort((a, b) => a[1].at - b[1].at);
  for (let i = 0; i < oldest.length - MAX_ENTRIES; i++) {
    cache.delete(oldest[i]![0]);
  }
}

export function setChainImage(userId: string, buffer: Buffer) {
  prune();
  cache.set(userId, { buffer: Buffer.from(buffer), at: Date.now() });
}

export function getChainImage(userId: string): Buffer | null {
  const entry = cache.get(userId);
  if (!entry) return null;
  if (Date.now() - entry.at > TTL_MS) {
    cache.delete(userId);
    return null;
  }
  return Buffer.from(entry.buffer);
}
