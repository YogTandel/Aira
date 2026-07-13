export type PendingJail = {
  guildId: string;
  targetId: string;
  moderatorId: string;
  reason: string;
  expiresAt: number;
};

const PENDING_TTL_MS = 60_000;
const pendingJails = new Map<string, PendingJail>();

export function pendingJailKey(guildId: string, moderatorId: string, targetId: string) {
  return `${guildId}:${moderatorId}:${targetId}`;
}

export function setPendingJail(input: Omit<PendingJail, 'expiresAt'>) {
  const key = pendingJailKey(input.guildId, input.moderatorId, input.targetId);
  pendingJails.set(key, {
    ...input,
    expiresAt: Date.now() + PENDING_TTL_MS,
  });
  return key;
}

export function getPendingJail(guildId: string, moderatorId: string, targetId: string) {
  return pendingJails.get(pendingJailKey(guildId, moderatorId, targetId)) ?? null;
}

export function takePendingJail(guildId: string, moderatorId: string, targetId: string) {
  const key = pendingJailKey(guildId, moderatorId, targetId);
  const pending = pendingJails.get(key);
  if (!pending) return null;
  pendingJails.delete(key);
  if (pending.expiresAt < Date.now()) return null;
  return pending;
}

export function clearPendingJail(guildId: string, moderatorId: string, targetId: string) {
  pendingJails.delete(pendingJailKey(guildId, moderatorId, targetId));
}
