import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson, fetchText, normalizeTarget } from '@/social/notify/fetchers/http';
import { formatAudienceCount } from '@/social/notify/search/format';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

const CHANNEL_ID_RE = /^UC[\w-]{22}$/i;
const HANDLE_LIKE_RE = /^[\w.-]+$/;

async function canonicalizeYoutubeChannelId(channelId: string): Promise<string> {
  const key = apiKey();
  if (!key) return channelId;

  try {
    const data = await fetchJson<{ items?: { id: string }[] }>(
      `https://www.googleapis.com/youtube/v3/channels?part=id&id=${encodeURIComponent(channelId)}&key=${key}`,
    );
    return data.items?.[0]?.id ?? channelId;
  } catch {
    return channelId;
  }
}

function apiKey(): string | null {
  const key = socialNotifyConfig.youtubeApiKey;
  return key || null;
}

async function fetchChannelSuggestions(
  channelIds: string[],
): Promise<CreatorSuggestion[]> {
  const key = apiKey();
  if (!key || !channelIds.length) return [];

  const details = await fetchJson<{
    items?: {
      id: string;
      snippet?: {
        title?: string;
        customUrl?: string;
        thumbnails?: { default?: { url?: string } };
      };
      statistics?: { subscriberCount?: string };
    }[];
  }>(
    `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelIds.join(',')}&key=${key}`,
  );

  const detailById = new Map((details.items ?? []).map((item) => [item.id, item]));
  const results: CreatorSuggestion[] = [];

  for (const channelId of channelIds) {
    const detail = detailById.get(channelId);
    const title = detail?.snippet?.title;
    if (!title) continue;

    const handle = detail.snippet?.customUrl?.replace(/^@/, '');
    const subs = formatAudienceCount(detail.statistics?.subscriberCount ?? '');
    const label = handle ? `${title} (@${handle})` : title;
    const name = subs ? `${label} · ${subs} subs` : label;

    results.push({
      name: truncateChoice(name),
      value: channelId.slice(0, 100),
      iconUrl: detail.snippet?.thumbnails?.default?.url,
      subtitle: subs ? `${subs} subscribers` : handle ? `@${handle}` : undefined,
    });
  }

  return results;
}

async function resolveChannelIdByHandle(handle: string): Promise<string | null> {
  const key = apiKey();
  if (!key) return null;

  try {
    const data = await fetchJson<{ items?: { id: string }[] }>(
      `https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=${encodeURIComponent(handle)}&key=${key}`,
    );
    return data.items?.[0]?.id ?? null;
  } catch {
    return null;
  }
}

async function searchChannelIdsByQuery(query: string, limit: number): Promise<string[]> {
  const key = apiKey();
  if (!key) return [];

  const data = await fetchJson<{
    items?: { id?: { channelId?: string } }[];
  }>(
    `https://www.googleapis.com/youtube/v3/search?part=id&type=channel&q=${encodeURIComponent(query)}&maxResults=${Math.min(limit, 25)}&key=${key}`,
  );

  return (data.items ?? [])
    .map((item) => item.id?.channelId)
    .filter((id): id is string => Boolean(id));
}

export async function searchYoutubeChannels(
  query: string,
  limit = 25,
): Promise<CreatorSuggestion[]> {
  const trimmed = query.trim().replace(/^@/, '');
  if (!apiKey() || trimmed.length < 2) return [];

  const orderedIds: string[] = [];
  const seen = new Set<string>();

  const pushId = (id: string) => {
    const key = id.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    orderedIds.push(id);
  };

  if (HANDLE_LIKE_RE.test(trimmed)) {
    const byHandle = await resolveChannelIdByHandle(trimmed);
    if (byHandle) pushId(byHandle);
  }

  try {
    for (const id of await searchChannelIdsByQuery(trimmed, limit)) {
      pushId(id);
      if (orderedIds.length >= limit) break;
    }
  } catch {
    // handle-only result may still succeed
  }

  if (!orderedIds.length) return [];

  return fetchChannelSuggestions(orderedIds.slice(0, limit));
}

export async function resolveYoutubeChannelId(input: string): Promise<string | null> {
  const trimmed = input.trim();
  if (CHANNEL_ID_RE.test(trimmed)) {
    return canonicalizeYoutubeChannelId(trimmed);
  }

  const handle = normalizeTarget(trimmed.replace(/^https?:\/\/(?:www\.)?youtube\.com\/@?/i, ''));
  if (CHANNEL_ID_RE.test(handle)) return handle;

  const urlMatch = trimmed.match(/youtube\.com\/channel\/(UC[\w-]{22})/i);
  if (urlMatch) return urlMatch[1];

  const handleFromUrl = trimmed.match(/youtube\.com\/@([\w.-]+)/i);
  const searchHandle = handleFromUrl?.[1] ?? (trimmed.startsWith('@') ? trimmed.slice(1) : null);

  if (searchHandle) {
    const byHandle = await resolveChannelIdByHandle(searchHandle);
    if (byHandle) return byHandle;

    try {
      const html = await fetchText(`https://www.youtube.com/@${searchHandle}`);
      const match = html.match(/"channelId":"(UC[\w-]{22})"/);
      if (match) return match[1];
      const external = html.match(/"externalId":"(UC[\w-]{22})"/);
      if (external) return external[1];
    } catch {
      // fall through
    }
  }

  if (trimmed.length >= 2 && apiKey() && !trimmed.includes('/')) {
    const results = await searchYoutubeChannels(trimmed, 1);
    if (results[0]?.value) return results[0].value;
  }

  return null;
}

export function normalizeYoutubeTarget(input: string): Promise<string> {
  return resolveYoutubeChannelId(input).then((id) => {
    if (!id) throw new Error('Invalid YouTube channel URL, @handle, or channel ID');
    return id;
  });
}
