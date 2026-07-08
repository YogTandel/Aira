import { fetchJson, normalizeTarget } from '@/social/notify/fetchers/http';
import type { FetchResult, NotifyContent } from '@/social/notify/types';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

type KickChannel = {
  slug: string;
  user?: { username?: string; profile_pic?: string };
  livestream?: {
    id: number;
    session_title?: string;
    thumbnail?: { src?: string };
  } | null;
};

export async function fetchKick(slug: string): Promise<FetchResult> {
  const target = normalizeTarget(slug);
  const data = await fetchJson<KickChannel>(
    `https://kick.com/api/v2/channels/${encodeURIComponent(target)}`,
  );

  const live = data.livestream;
  if (!live) return { contents: [], live: false };

  const authorName = data.user?.username ?? target;

  const contents: NotifyContent[] = [
    {
      kind: 'live',
      platform: 'kick',
      target,
      contentId: String(live.id),
      title: live.session_title || `${authorName} is live`,
      originalUrl: `https://kick.com/${target}`,
      thumbnailUrl: live.thumbnail?.src,
      authorName,
      authorIconUrl: data.user?.profile_pic,
      isLive: true,
    },
  ];

  return { contents, live: true };
}

export async function searchKickChannels(
  query: string,
  limit = 25,
): Promise<CreatorSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  try {
    const data = await fetchJson<
      | { slug?: string; user?: { username?: string; profile_pic?: string } }[]
      | { data?: { slug?: string; user?: { username?: string; profile_pic?: string } }[] }
    >(
      `https://kick.com/api/v2/channels/search?searchedValue=${encodeURIComponent(trimmed)}`,
    );

    const list = Array.isArray(data) ? data : (data.data ?? []);

    const results: CreatorSuggestion[] = [];
    for (const channel of list.slice(0, limit)) {
      const slug = channel.slug;
      const username = channel.user?.username ?? slug;
      if (!slug) continue;
      results.push({
        name: truncateChoice(String(username)),
        value: String(slug).slice(0, 100),
        iconUrl: channel.user?.profile_pic,
        subtitle: `@${slug}`,
      });
    }
    return results;
  } catch {
    const slug = normalizeTarget(trimmed);
    if (/^[\w-]{2,25}$/.test(slug)) {
      return [{ name: truncateChoice(slug), value: slug.slice(0, 100) }];
    }
    return [];
  }
}

export function normalizeKickTarget(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/kick\.com\/([\w]+)/i)?.[1];
  return normalizeTarget(fromUrl ?? trimmed);
}
