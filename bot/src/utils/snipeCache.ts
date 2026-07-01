/**
 * Snipe cache — local Map for instant writes on messageCreate,
 * Redis for persistence and cross-instance reads.
 */

import { cacheDel, cacheGetJson, cacheSetJson } from '@/lib/cache';

export interface SnipeData {
  messageId?: string;
  content: string;
  authorId: string;
  authorTag: string;
  authorAvatar: string;
  timestamp: number;
  channelId: string;
  guildId: string;
  attachments: { url: string; name: string }[];
  stickerUrl?: string;
}

const MAX_SNIPES = 5;
const SNIPE_TTL = 30 * 60;

const cache = new Map<string, SnipeData[]>();
const messageSentCache = new Map<string, SnipeData[]>();

function snipeKey(channelId: string) {
  return `aira:snipe:${channelId}`;
}

function sentKey(channelId: string) {
  return `aira:sent:${channelId}`;
}

function persistSnipes(channelId: string, arr: SnipeData[]) {
  void cacheSetJson(snipeKey(channelId), arr, SNIPE_TTL);
}

function persistSent(channelId: string, arr: SnipeData[]) {
  void cacheSetJson(sentKey(channelId), arr, SNIPE_TTL);
}

async function hydrateSnipes(channelId: string) {
  if (cache.has(channelId)) return cache.get(channelId)!;

  const remote = await cacheGetJson<SnipeData[]>(snipeKey(channelId));
  if (remote?.length) {
    cache.set(channelId, remote);
    return remote;
  }

  return [];
}

export function addSnipe(data: SnipeData): void {
  const arr = cache.get(data.channelId) ?? [];
  arr.unshift(data);
  if (arr.length > MAX_SNIPES) arr.pop();
  cache.set(data.channelId, arr);
  persistSnipes(data.channelId, arr);
}

export function cacheSentMessage(data: SnipeData): void {
  const arr = messageSentCache.get(data.channelId) ?? [];
  arr.unshift(data);
  if (arr.length > MAX_SNIPES) arr.pop();
  messageSentCache.set(data.channelId, arr);
  persistSent(data.channelId, arr);
}

export function promoteSentToSnipe(channelId: string, messageId?: string): SnipeData | null {
  const sent = messageSentCache.get(channelId);
  if (!sent?.length) return null;

  const data = messageId ? (sent.find((s) => s.messageId === messageId) ?? sent[0]) : sent[0];
  if (!data) return null;

  addSnipe(data);
  return data;
}

export async function getSnipes(
  channelId: string,
  index?: number,
): Promise<SnipeData[] | SnipeData | null> {
  let arr = cache.get(channelId);
  if (!arr?.length) {
    arr = await hydrateSnipes(channelId);
  }

  if (!arr.length) return null;

  if (index !== undefined) {
    return arr[index - 1] ?? null;
  }

  return arr;
}

export async function clearChannel(channelId: string): Promise<void> {
  cache.delete(channelId);
  messageSentCache.delete(channelId);
  await cacheDel(snipeKey(channelId));
  await cacheDel(sentKey(channelId));
}

export async function clearGuild(_guildId: string): Promise<void> {
  for (const chId of cache.keys()) {
    cache.delete(chId);
    await cacheDel(snipeKey(chId));
  }
  for (const chId of messageSentCache.keys()) {
    messageSentCache.delete(chId);
    await cacheDel(sentKey(chId));
  }
}
