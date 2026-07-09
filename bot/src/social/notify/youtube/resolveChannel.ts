import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson, fetchText, normalizeTarget } from '@/social/notify/fetchers/http';
import { formatAudienceCount } from '@/social/notify/search/format';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

const CHANNEL_ID_RE = /^UC[\w-]{22}$/;

export async function searchYoutubeChannels(
  query: string,
  limit = 25,
): Promise<CreatorSuggestion[]> {
  const trimmed = query.trim();
  if (!socialNotifyConfig.youtubeApiKey || trimmed.length < 2) return [];

  const data = await fetchJson<{
    items?: {
      id?: { channelId?: string };
      snippet?: {
        title?: string;
        customUrl?: string;
        thumbnails?: { default?: { url?: string } };
      };
    }[];
  }>(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(trimmed)}&maxResults=${Math.min(limit, 25)}&key=${socialNotifyConfig.youtubeApiKey}`,
  );

  const channelIds = (data.items ?? [])
    .map((item) => item.id?.channelId)
    .filter((id): id is string => Boolean(id));

  if (!channelIds.length) return [];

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
    `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${channelIds.join(',')}&key=${socialNotifyConfig.youtubeApiKey}`,
  );

  const detailById = new Map((details.items ?? []).map((item) => [item.id, item]));

  const results: CreatorSuggestion[] = [];
  for (const channelId of channelIds) {
    const detail = detailById.get(channelId);
    const searchItem = data.items?.find((item) => item.id?.channelId === channelId);
    const title = detail?.snippet?.title ?? searchItem?.snippet?.title;
    if (!title) continue;

    const handle = detail?.snippet?.customUrl?.replace(/^@/, '');
    const subs = formatAudienceCount(detail?.statistics?.subscriberCount ?? '');
    const label = handle ? `${title} (@${handle})` : title;
    const name = subs ? `${label} · ${subs} subs` : label;
    const iconUrl =
      detail?.snippet?.thumbnails?.default?.url ??
      searchItem?.snippet?.thumbnails?.default?.url;

    results.push({
      name: truncateChoice(name),
      value: channelId.slice(0, 100),
      iconUrl,
      subtitle: subs ? `${subs} subscribers` : handle ? `@${handle}` : undefined,
    });
  }

  return results;
}

export async function resolveYoutubeChannelId(input: string): Promise<string | null> {
  const trimmed = input.trim();
  if (CHANNEL_ID_RE.test(trimmed)) return trimmed;

  const handle = normalizeTarget(trimmed.replace(/^https?:\/\/(?:www\.)?youtube\.com\/@?/i, ''));
  if (CHANNEL_ID_RE.test(handle)) return handle;

  const urlMatch = trimmed.match(/youtube\.com\/channel\/(UC[\w-]{22})/i);
  if (urlMatch) return urlMatch[1];

  const handleFromUrl = trimmed.match(/youtube\.com\/@([\w.-]+)/i);
  const searchHandle = handleFromUrl?.[1] ?? (trimmed.startsWith('@') ? trimmed.slice(1) : null);

  if (searchHandle && socialNotifyConfig.youtubeApiKey) {
    const data = await fetchJson<{
      items?: { id: string }[];
    }>(
      `https://www.googleapis.com/youtube/v3/channels?part=id&forHandle=${encodeURIComponent(searchHandle)}&key=${socialNotifyConfig.youtubeApiKey}`,
    );
    if (data.items?.[0]?.id) return data.items[0].id;
  }

  if (searchHandle) {
    const html = await fetchText(`https://www.youtube.com/@${searchHandle}`);
    const match = html.match(/"channelId":"(UC[\w-]{22})"/);
    if (match) return match[1];
    const external = html.match(/"externalId":"(UC[\w-]{22})"/);
    if (external) return external[1];
  }

  if (trimmed.length >= 2 && socialNotifyConfig.youtubeApiKey && !trimmed.includes('/')) {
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
