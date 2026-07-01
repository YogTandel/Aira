/**
 * AFK cache — Redis-backed with in-memory L1 via cache layer.
 */

import { cacheDelMany, cacheGetJson, cacheSetJson } from '@/lib/cache';

export interface AfkEntry {
  userId: string;
  guildId: string;
  scope: 'server' | 'global';
  reason?: string;
  timestamp: number;
}

const AFK_TTL = 7 * 24 * 60 * 60;

function serverKey(guildId: string, userId: string) {
  return `aira:afk:server:${guildId}:${userId}`;
}

function globalKey(userId: string) {
  return `aira:afk:global:${userId}`;
}

export async function setAfk(entry: AfkEntry): Promise<void> {
  const key = entry.scope === 'global' ? globalKey(entry.userId) : serverKey(entry.guildId, entry.userId);
  await cacheSetJson(key, entry, AFK_TTL);
}

export async function getServerAfk(guildId: string, userId: string): Promise<AfkEntry | undefined> {
  return (await cacheGetJson<AfkEntry>(serverKey(guildId, userId))) ?? undefined;
}

export async function getGlobalAfk(userId: string): Promise<AfkEntry | undefined> {
  const entry = await cacheGetJson<AfkEntry>(globalKey(userId));
  if (entry?.scope === 'global') return entry;
  return undefined;
}

export async function getAfk(guildId: string, userId: string): Promise<AfkEntry | undefined> {
  return (await getServerAfk(guildId, userId)) ?? (await getGlobalAfk(userId));
}

export async function removeAfk(guildId: string, userId: string): Promise<boolean> {
  const server = await getServerAfk(guildId, userId);
  const global = await getGlobalAfk(userId);

  await cacheDelMany([serverKey(guildId, userId), globalKey(userId)]);

  return Boolean(server || global);
}

export async function hasAfk(guildId: string, userId: string): Promise<boolean> {
  return Boolean(await getAfk(guildId, userId));
}
