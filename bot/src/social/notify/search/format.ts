export function formatAudienceCount(count: string | number): string {
  const num = typeof count === 'string' ? Number.parseInt(count, 10) : count;
  if (!Number.isFinite(num) || num < 0) return '';

  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(num);
}
