import { cacheDel, cacheGetJson, cacheSetJson } from '@/lib/cache';
import type { TicketSetupSession } from '@/ticket/types';

const PREFIX = 'aira:ticket:setup:';
const TTL = 60 * 60;

function key(messageId: string) {
  return `${PREFIX}${messageId}`;
}

export async function getSetupSession(messageId: string) {
  return cacheGetJson<TicketSetupSession>(key(messageId));
}

export async function saveSetupSession(messageId: string, session: TicketSetupSession) {
  await cacheSetJson(key(messageId), session, TTL);
}

export async function clearSetupSession(messageId: string) {
  await cacheDel(key(messageId));
}
