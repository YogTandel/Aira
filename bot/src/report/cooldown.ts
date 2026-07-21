const COOLDOWN_MS = 5 * 60 * 60 * 1000; // 5 hours, same as ihrz

const lastReportAt = new Map<string, number>();

/** Returns ms remaining on cooldown, or 0 if the user can report now. */
export function getReportCooldownRemaining(userId: string): number {
  const last = lastReportAt.get(userId);
  if (!last) return 0;
  const remaining = COOLDOWN_MS - (Date.now() - last);
  return remaining > 0 ? remaining : 0;
}

export function markReportSent(userId: string) {
  lastReportAt.set(userId, Date.now());
}

export function formatCooldown(ms: number): string {
  const hours = Math.floor(ms / (60 * 60 * 1000));
  const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000));

  if (hours > 0) return `${hours}h ${minutes}m`;
  const seconds = Math.floor((ms % (60 * 1000)) / 1000);
  return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
}
