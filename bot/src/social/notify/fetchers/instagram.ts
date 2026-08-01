import { normalizeTarget } from '@/social/notify/fetchers/http';
import {
  assertInstagramGraphUsername,
  getInstagramGraphMe,
  getLatestInstagramGraphPost,
  notifyContentFromGraphPost,
} from '@/social/notify/fetchers/instagramGraph';
import type { FetchResult } from '@/social/notify/types';
import type { CreatorSuggestion } from '@/social/notify/search/types';
import { truncateChoice } from '@/social/notify/search/types';

/**
 * Fetch latest post for the Graph-linked Instagram account.
 * `username` must match INSTAGRAM_ACCESS_TOKEN's /me username (or be empty).
 */
export async function fetchInstagram(username: string): Promise<FetchResult> {
  const meUsername = await assertInstagramGraphUsername(username);
  const post = await getLatestInstagramGraphPost();
  if (!post) return { contents: [], live: false };
  return {
    contents: [notifyContentFromGraphPost(post, meUsername)],
    live: false,
  };
}

/** Autocomplete stays local/fast — Discord requires a respond within ~3s. */
export function suggestInstagramUsers(query: string): CreatorSuggestion[] {
  const fromUrl = normalizeInstagramTarget(query);
  const user = fromUrl || normalizeTarget(query);
  if (user.length < 2 || !/^[\w.]{1,30}$/.test(user)) return [];

  return [{ name: truncateChoice(`@${user}`), value: user.slice(0, 100) }];
}

/**
 * `/instagram find` — verify against Graph /me (linked account only).
 */
export async function searchInstagramCreators(query: string): Promise<CreatorSuggestion[]> {
  const user = normalizeInstagramTarget(query);
  if (user.length < 2 || !/^[\w.]{1,30}$/.test(user)) return [];

  try {
    const me = await assertInstagramGraphUsername(user);
    return [
      {
        name: truncateChoice(`@${me}`),
        value: me.slice(0, 100),
        subtitle: 'Linked Instagram Graph account',
      },
    ];
  } catch (err) {
    // Still surface the linked account when query doesn't match.
    try {
      const me = await getInstagramGraphMe();
      return [
        {
          name: truncateChoice(`@${me.username}`),
          value: me.username.slice(0, 100),
          subtitle: (err as Error).message.slice(0, 100),
        },
      ];
    } catch (inner) {
      return [
        {
          name: truncateChoice(`@${user}`),
          value: user.slice(0, 100),
          subtitle: ((inner as Error).message || (err as Error).message).slice(0, 100),
        },
      ];
    }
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
