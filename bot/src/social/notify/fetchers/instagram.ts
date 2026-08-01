import { splitEmbedText } from '@/social/notify/format';
import {
  fetchInstagramProfile,
  type InstagramProfileSnapshot,
} from '@/social/notify/fetchers/instagramClient';
import { formatInstagramFetchError } from '@/social/notify/fetchers/instagramDiagnostics';
import { normalizeTarget } from '@/social/notify/fetchers/http';
import { socialNotifyConfig } from '@/social/embed/config';
import {
  getInstagramGraphMe,
  getLatestInstagramGraphPost,
  notifyContentFromGraphPost,
} from '@/social/notify/fetchers/instagramGraph';
import type { FetchResult, NotifyContent } from '@/social/notify/types';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

function contentFromSnapshot(profile: InstagramProfileSnapshot): NotifyContent | null {
  if (!profile.latestShortcode) return null;

  const path = profile.latestIsReel ? 'reel' : 'p';
  const originalUrl = `https://www.instagram.com/${path}/${profile.latestShortcode}/`;
  const text = profile.latestCaption
    ? splitEmbedText(profile.latestCaption)
    : { title: `New post from ${profile.displayName}` };

  return {
    kind: 'post',
    platform: 'instagram',
    target: profile.username,
    contentId: profile.latestShortcode,
    title: text.title,
    description: text.description ?? profile.latestCaption ?? undefined,
    originalUrl,
    thumbnailUrl: profile.latestThumbUrl,
    authorName: profile.displayName,
    authorIconUrl: profile.avatarUrl,
    mediaType: profile.latestIsReel ? 'VIDEO' : 'IMAGE',
    postedAt: undefined,
  };
}

/**
 * Any public @username via sessionless scrape (mirrors / sidecar / anon Meta via WARP).
 * Optional Graph fast-path only when the username matches INSTAGRAM_ACCESS_TOKEN's /me.
 */
export async function fetchInstagram(username: string): Promise<FetchResult> {
  const target = normalizeInstagramTarget(username);

  // Optional: owned account via Graph (reliable for that one account only).
  if (socialNotifyConfig.instagramAccessToken) {
    try {
      const me = await getInstagramGraphMe();
      if (me.username === target) {
        const post = await getLatestInstagramGraphPost();
        if (post) {
          return {
            contents: [notifyContentFromGraphPost(post, me.username)],
            live: false,
          };
        }
      }
    } catch {
      // Fall through to public scrape.
    }
  }

  const profile = await fetchInstagramProfile(target);
  const content = contentFromSnapshot(profile);
  return { contents: content ? [content] : [], live: false };
}

/** Autocomplete stays local/fast — Discord requires a respond within ~3s. */
export function suggestInstagramUsers(query: string): CreatorSuggestion[] {
  const fromUrl = normalizeInstagramTarget(query);
  const user = fromUrl || normalizeTarget(query);
  if (user.length < 2 || !/^[\w.]{1,30}$/.test(user)) return [];

  return [{ name: truncateChoice(`@${user}`), value: user.slice(0, 100) }];
}

/**
 * `/instagram find` — verify any public username via sessionless scrape.
 */
export async function searchInstagramCreators(query: string): Promise<CreatorSuggestion[]> {
  const user = normalizeInstagramTarget(query);
  if (user.length < 2 || !/^[\w.]{1,30}$/.test(user)) return [];

  try {
    const profile = await fetchInstagramProfile(user);
    return [
      {
        name: truncateChoice(profile.displayName),
        value: profile.username.slice(0, 100),
        subtitle: `@${profile.username}`,
        iconUrl: profile.avatarUrl,
      },
    ];
  } catch (err) {
    return [
      {
        name: truncateChoice(`@${user}`),
        value: user.slice(0, 100),
        subtitle: formatInstagramFetchError((err as Error).message).slice(0, 100),
      },
    ];
  }
}

export function normalizeInstagramTarget(input: string): string {
  const trimmed = input.trim();
  const fromUrl = trimmed.match(/instagram\.com\/([\w.]+)/i)?.[1];
  if (fromUrl && !['p', 'reel', 'reels', 'stories'].includes(fromUrl.toLowerCase())) {
    return normalizeTarget(fromUrl);
  }
  return normalizeTarget(trimmed);
}
