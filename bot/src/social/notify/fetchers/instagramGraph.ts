import { socialNotifyConfig } from '@/social/embed/config';
import type { NotifyContent } from '@/social/notify/types';

export type InstagramGraphMe = {
  id: string;
  username: string;
};

export type InstagramGraphMedia = {
  id: string;
  caption?: string | null;
  media_type?: string | null;
  media_url?: string | null;
  thumbnail_url?: string | null;
  permalink?: string | null;
  timestamp?: string | null;
};

function requireAccessToken(): string {
  const token = socialNotifyConfig.instagramAccessToken;
  if (!token) {
    throw new Error(
      'Instagram Graph token missing. Set INSTAGRAM_ACCESS_TOKEN (long-lived Creator/Business token).',
    );
  }
  return token;
}

async function graphJson(pathAndQuery: string): Promise<any> {
  const token = requireAccessToken();
  const sep = pathAndQuery.includes('?') ? '&' : '?';
  const url = `https://graph.instagram.com${pathAndQuery}${sep}access_token=${encodeURIComponent(token)}`;
  const res = await fetch(url);
  const json = (await res.json().catch(() => ({}))) as {
    error?: { message?: string };
  };

  if (!res.ok || json.error) {
    const msg = json.error?.message ?? `HTTP ${res.status}`;
    throw new Error(`Instagram Graph API error: ${msg}`);
  }

  return json;
}

/** Linked Creator/Business account for the configured token. */
export async function getInstagramGraphMe(): Promise<InstagramGraphMe> {
  const json = await graphJson('/me?fields=id,username');
  if (!json?.id || !json?.username) {
    throw new Error('Instagram Graph /me returned no username. Check INSTAGRAM_ACCESS_TOKEN.');
  }
  return { id: String(json.id), username: String(json.username).toLowerCase() };
}

/** Latest media item for the linked account (same fields as the reference notifier). */
export async function getLatestInstagramGraphPost(): Promise<InstagramGraphMedia | null> {
  const json = await graphJson(
    '/me/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp',
  );
  const first = json?.data?.[0] as InstagramGraphMedia | undefined;
  return first?.id ? first : null;
}

/** Image URL for Discord embed: media for IMAGE/CAROUSEL, thumbnail for VIDEO/reels. */
export function graphMediaImageUrl(post: InstagramGraphMedia): string | undefined {
  const type = String(post.media_type ?? '').toUpperCase();
  if (type === 'IMAGE' || type === 'CAROUSEL_ALBUM') {
    return post.media_url || post.thumbnail_url || undefined;
  }
  if (type === 'VIDEO') {
    return post.thumbnail_url || undefined;
  }
  return post.thumbnail_url || post.media_url || undefined;
}

export function notifyContentFromGraphPost(
  post: InstagramGraphMedia,
  username: string,
): NotifyContent {
  const caption = post.caption?.trim() || '';

  return {
    kind: 'post',
    platform: 'instagram',
    target: username,
    contentId: String(post.id),
    title: caption ? caption.slice(0, 256) : `New post from @${username}`,
    description: caption || undefined,
    originalUrl: post.permalink || `https://www.instagram.com/${username}/`,
    thumbnailUrl: graphMediaImageUrl(post),
    authorName: `@${username}`,
    mediaType: post.media_type ? String(post.media_type) : undefined,
    mediaUrl: post.media_url || undefined,
    postedAt: post.timestamp || undefined,
  };
}

/**
 * Ensure subscribe/find target matches the Graph-linked account.
 * Returns the canonical lowercase username from /me.
 */
export async function assertInstagramGraphUsername(requested: string): Promise<string> {
  const me = await getInstagramGraphMe();
  const want = requested.trim().replace(/^@/, '').toLowerCase();
  if (want && want !== me.username) {
    throw new Error(
      `Instagram notify is linked to @${me.username} (INSTAGRAM_ACCESS_TOKEN). ` +
        `Subscribe with that username, not @${want}.`,
    );
  }
  return me.username;
}
