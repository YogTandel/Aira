/** Parse ISO 8601 duration (e.g. PT1H2M30S) to seconds. */
export function parseIso8601Duration(raw?: string): number {
  if (!raw || raw === 'P0D' || raw === 'PT0S') return 0;
  const match = raw.match(
    /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?/,
  );
  if (!match) return 0;
  const days = Number(match[1] ?? 0);
  const hours = Number(match[2] ?? 0);
  const minutes = Number(match[3] ?? 0);
  const seconds = Number(match[4] ?? 0);
  return days * 86_400 + hours * 3_600 + minutes * 60 + seconds;
}

export function isShortDuration(raw?: string): boolean {
  const secs = parseIso8601Duration(raw);
  return secs > 0 && secs <= 60;
}
