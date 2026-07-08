import { fetchJson, normalizeTarget } from '@/social/notify/fetchers/http';
import type { FetchResult, NotifyContent } from '@/social/notify/types';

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

  const contents: NotifyContent[] = [
    {
      kind: 'live',
      platform: 'kick',
      target,
      contentId: String(live.id),
      title: live.session_title || `${target} is live`,
      originalUrl: `https://kick.com/${target}`,
      thumbnailUrl: live.thumbnail?.src,
      authorName: data.user?.username ?? target,
      authorIconUrl: data.user?.profile_pic,
      isLive: true,
    },
  ];

  return { contents, live: true };
}

export function normalizeKickTarget(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/kick\.com\/([\w]+)/i)?.[1];
  return normalizeTarget(fromUrl ?? trimmed);
}
