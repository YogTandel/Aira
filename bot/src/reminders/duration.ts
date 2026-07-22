/**
 * Multi-unit duration parser for reminders — supports combined forms like
 * `1d2h30m`, as well as a single unit like `45m`.
 */
const UNIT_MS: Record<string, number> = {
  s: 1000,
  sec: 1000,
  secs: 1000,
  second: 1000,
  seconds: 1000,
  m: 60_000,
  min: 60_000,
  mins: 60_000,
  minute: 60_000,
  minutes: 60_000,
  h: 3_600_000,
  hr: 3_600_000,
  hrs: 3_600_000,
  hour: 3_600_000,
  hours: 3_600_000,
  d: 86_400_000,
  day: 86_400_000,
  days: 86_400_000,
  w: 604_800_000,
  week: 604_800_000,
  weeks: 604_800_000,
};

const TOKEN_RE = /(\d+)\s*([a-zA-Z]+)/g;

/** Parses "1d2h30m", "45m", "2 hours", etc. Returns milliseconds, or null if invalid/unparseable. */
export function parseReminderDuration(input: string): number | null {
  if (!input?.trim()) return null;

  const normalized = input.trim().toLowerCase().replace(/,/g, ' ');
  let totalMs = 0;
  let matchedAny = false;

  for (const match of normalized.matchAll(TOKEN_RE)) {
    const amount = Number(match[1]);
    const unit = match[2]!;
    const unitMs = UNIT_MS[unit];

    if (!Number.isFinite(amount) || !unitMs) {
      // Unknown token — reject rather than silently treating it as 0
      // (avoids ihrz's bug where garbage input created instantly-expired reminders).
      return null;
    }

    totalMs += amount * unitMs;
    matchedAny = true;
  }

  if (!matchedAny || totalMs <= 0) return null;
  return totalMs;
}

/** Human-readable duration label, e.g. "1d 2h 30m". */
export function formatReminderDuration(ms: number): string {
  if (ms <= 0) return '0m';

  const units: [string, number][] = [
    ['w', 604_800_000],
    ['d', 86_400_000],
    ['h', 3_600_000],
    ['m', 60_000],
    ['s', 1000],
  ];

  const parts: string[] = [];
  let remaining = ms;
  for (const [label, unitMs] of units) {
    const value = Math.floor(remaining / unitMs);
    if (value > 0) {
      parts.push(`${value}${label}`);
      remaining -= value * unitMs;
    }
  }

  return parts.slice(0, 2).join(' ') || '0m';
}
