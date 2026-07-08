import { socialNotifyConfig } from '@/social/embed/config';
import { fetchText, normalizeTarget } from '@/social/notify/fetchers/http';
import type { FetchResult, NotifyContent } from '@/social/notify/types';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

export async function fetchInstagram(username: string): Promise<FetchResult> {
  const target = normalizeTarget(username);
  const profileUrl = `https://www.instagram.com/${encodeURIComponent(target)}/`;

  const fetchUrl = socialNotifyConfig.instagramProxyUrl
    ? `${socialNotifyConfig.instagramProxyUrl.replace(/\/$/, '')}/${encodeURIComponent(target)}`
    : profileUrl;

  const html = await fetchText(fetchUrl, {
    headers: {
      Accept: 'text/html',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  });

  const shortcode =
    html.match(/"shortcode":"([A-Za-z0-9_-]+)"/)?.[1] ??
    html.match(/instagram\.com\/p\/([A-Za-z0-9_-]+)/)?.[1] ??
    html.match(/instagram\.com\/reel\/([A-Za-z0-9_-]+)/)?.[1];

  if (!shortcode) return { contents: [], live: false };

  const isReel = /instagram\.com\/reel\//.test(html) || html.includes(`"is_video":true`);
  const path = isReel ? 'reel' : 'p';
  const originalUrl = `https://www.instagram.com/${path}/${shortcode}/`;

  const thumb =
    html.match(/"display_url":"([^"]+)"/)?.[1]?.replace(/\\u0026/g, '&') ??
    html.match(/property="og:image" content="([^"]+)"/)?.[1];

  const caption =
    html.match(/"edge_media_to_caption"[^}]*"text":"([^"]*)"/)?.[1]?.replace(/\\n/g, '\n') ??
    html.match(/property="og:description" content="([^"]+)"/)?.[1];

  const contents: NotifyContent[] = [
    {
      kind: 'post',
      platform: 'instagram',
      target,
      contentId: shortcode,
      title: `@${target} posted`,
      description: caption,
      originalUrl,
      thumbnailUrl: thumb,
      authorName: `@${target}`,
    },
  ];

  return { contents, live: false };
}

export function suggestInstagramUsers(query: string): CreatorSuggestion[] {
  const user = normalizeTarget(query);
  if (user.length < 2 || !/^[\w.]{1,30}$/.test(user)) return [];

  return [{ name: truncateChoice(`@${user}`), value: user.slice(0, 100) }];
}

export function normalizeInstagramTarget(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/instagram\.com\/([\w.]+)/i)?.[1];
  if (fromUrl && !['p', 'reel', 'reels', 'stories'].includes(fromUrl.toLowerCase())) {
    return normalizeTarget(fromUrl);
  }
  return normalizeTarget(trimmed);
}
