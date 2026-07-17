import type { GreetingKind, GreetingMessageType } from '@/greeting/types';

export type PendingGreetingSetup = {
  kind: GreetingKind;
  type: GreetingMessageType;
  channelId: string;
};

const pending = new Map<string, PendingGreetingSetup>();

function key(guildId: string, userId: string) {
  return `${guildId}:${userId}`;
}

export function setPendingGreetingSetup(
  guildId: string,
  userId: string,
  data: PendingGreetingSetup,
) {
  pending.set(key(guildId, userId), data);
}

export function getPendingGreetingSetup(guildId: string, userId: string) {
  return pending.get(key(guildId, userId)) ?? null;
}

export function clearPendingGreetingSetup(guildId: string, userId: string) {
  pending.delete(key(guildId, userId));
}

export function takePendingGreetingSetup(guildId: string, userId: string) {
  const k = key(guildId, userId);
  const data = pending.get(k) ?? null;
  pending.delete(k);
  return data;
}
