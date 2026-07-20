const SHORTCODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const INSTAGRAM_EPOCH_MS = 1314220021721;

/** Decode IG shortcode → post time (ms). Newer posts have larger values. */
export function decodeShortcodeToTimestampMs(shortcode: string): number | null {
  if (!/^[A-Za-z0-9_-]{5,30}$/.test(shortcode)) return null;

  let id = 0n;
  for (const char of shortcode) {
    const idx = SHORTCODE_ALPHABET.indexOf(char);
    if (idx < 0) return null;
    id = id * 64n + BigInt(idx);
  }

  const timestampMs = Number(id >> 23n) + INSTAGRAM_EPOCH_MS;
  if (!Number.isFinite(timestampMs) || timestampMs < INSTAGRAM_EPOCH_MS) return null;
  if (timestampMs > Date.now() + 86_400_000) return null;
  return timestampMs;
}

export type RankedShortcode = {
  shortcode: string;
  timestampMs: number;
};

/** Pick chronologically newest post from candidates. */
export function pickNewestByShortcode<T extends RankedShortcode>(posts: T[]): T | null {
  if (!posts.length) return null;
  return posts.reduce((best, cur) => (cur.timestampMs > best.timestampMs ? cur : best));
}

export function rankShortcode(shortcode: string): RankedShortcode | null {
  const timestampMs = decodeShortcodeToTimestampMs(shortcode);
  if (timestampMs == null) return null;
  return { shortcode, timestampMs };
}
