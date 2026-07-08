import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson, fetchText, normalizeTarget } from '@/social/notify/fetchers/http';
import type { FetchResult, NotifyContent } from '@/social/notify/types';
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
      snippet?: { title?: string; customUrl?: string };
    }[];
  }>(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(trimmed)}&maxResults=${Math.min(limit, 25)}&key=${socialNotifyConfig.youtubeApiKey}`,
  );

  return (data.items ?? [])
    .map((item) => {
      const channelId = item.id?.channelId;
      const title = item.snippet?.title;
      if (!channelId || !title) return null;

      const handle = item.snippet?.customUrl?.replace(/^@/, '');
      const label = handle ? `${title} (@${handle})` : title;

      return {
        name: truncateChoice(label),
        value: channelId.slice(0, 100),
      };
    })
    .filter((item): item is CreatorSuggestion => item !== null);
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

function parseRssEntry(xml: string, index: number): { id: string; title: string; link: string } | null {
  const entryMatch = xml.match(new RegExp(`<entry>([\\s\\S]*?)</entry>`, 'g'));
  if (!entryMatch?.[index]) return null;
  const entry = entryMatch[index];
  const id = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
  const title = entry.match(/<title>([^<]*)<\/title>/)?.[1];
  const link = entry.match(/<link rel="alternate" href="([^"]+)"/)?.[1];
  if (!id || !title || !link) return null;
  return { id, title: decodeXml(title), link };
}

function decodeXml(value: string) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

export async function fetchYoutube(target: string): Promise<FetchResult> {
  const channelId = await resolveYoutubeChannelId(target);
  if (!channelId) throw new Error('Could not resolve YouTube channel');

  const xml = await fetchText(
    `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
  );

  const latest = parseRssEntry(xml, 0);
  if (!latest) return { contents: [], live: false };

  const isLive =
    /#live/i.test(latest.link) ||
    /<media:description>[^<]*live/i.test(xml) ||
    latest.title.toLowerCase().includes('live');

  const contents: NotifyContent[] = [];

  if (isLive) {
    contents.push({
      kind: 'live',
      platform: 'youtube',
      target: channelId,
      contentId: `live:${latest.id}`,
      title: latest.title,
      originalUrl: latest.link,
      thumbnailUrl: `https://i.ytimg.com/vi/${latest.id}/hqdefault.jpg`,
      authorName: target,
      isLive: true,
    });
  } else {
    contents.push({
      kind: 'upload',
      platform: 'youtube',
      target: channelId,
      contentId: latest.id,
      title: latest.title,
      originalUrl: latest.link,
      thumbnailUrl: `https://i.ytimg.com/vi/${latest.id}/hqdefault.jpg`,
      authorName: target,
    });
  }

  return { contents, live: isLive };
}

export function normalizeYoutubeTarget(input: string): Promise<string> {
  return resolveYoutubeChannelId(input).then((id) => {
    if (!id) throw new Error('Invalid YouTube channel URL, @handle, or channel ID');
    return id;
  });
}
