import { fetchText } from '@/social/notify/fetchers/http';
import { unescapeJsonString } from '@/social/notify/format';
import type { InstagramProfileSnapshot } from '@/social/notify/fetchers/instagramClient';

/** Sessionless mirrors that render public IG profiles as HTML (no Meta login). */
export const IMGINN_MIRRORS = ['https://imginn.com', 'https://imgsed.com'] as const;

function decodeHtmlAttr(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return unescapeJsonString(value.replace(/&amp;/g, '&').replace(/&quot;/g, '"'));
}

export function parseProfileFromImginnHtml(
  username: string,
  html: string,
): InstagramProfileSnapshot | null {
  if (!html || html.length < 400) return null;
  if (/cf-challenge|just a moment/i.test(html) && !html.includes('/p/')) return null;

  const shortcode =
    html.match(/href="\/p\/([A-Za-z0-9_-]+)\/"/)?.[1] ??
    html.match(/href="\/reel\/([A-Za-z0-9_-]+)\/"/)?.[1];

  const ogTitle = html.match(/property="og:title" content="([^"]+)"/)?.[1];
  const ogDesc = html.match(/property="og:description" content="([^"]+)"/)?.[1];
  const ogImage = html.match(/property="og:image" content="([^"]+)"/)?.[1];

  let displayName = `@${username}`;
  if (ogTitle) {
    const fromTitle = ogTitle.match(/^([^(]+)\(@/);
    if (fromTitle?.[1]?.trim()) displayName = fromTitle[1].trim();
  }

  let bio: string | undefined;
  if (ogDesc) {
    const bioMatch = ogDesc.match(/^(.+?)(?:\s+\d[\d.,]*[KMB]?\s+Followers)/i);
    bio = bioMatch?.[1]?.trim() || undefined;
  }

  const caption =
    html.match(/class="item"[\s\S]{0,800}?<img alt="([^"]+)"/)?.[1] ??
    html.match(/<img alt="([^"]+)" src="[^"]*" data-src="/)?.[1];

  const thumb =
    html.match(/data-srcs="([^"]+)"/)?.[1]?.split(',')[0]?.trim() ??
    html.match(/class="item"[\s\S]{0,800}?data-src="([^"]+)"/)?.[1];

  const isReel = Boolean(
    shortcode && html.match(/href="\/reel\/([A-Za-z0-9_-]+)\/"/)?.[1] === shortcode,
  );

  if (!shortcode && !ogImage && displayName === `@${username}`) return null;

  return {
    username,
    displayName,
    avatarUrl: decodeHtmlAttr(ogImage),
    bio,
    latestShortcode: shortcode,
    latestIsReel: shortcode ? isReel : undefined,
    latestCaption: caption ? decodeHtmlAttr(caption) : undefined,
    latestThumbUrl: decodeHtmlAttr(thumb),
  };
}

export async function fetchViaImginnMirrors(
  username: string,
  mirrors: readonly string[] = IMGINN_MIRRORS,
): Promise<InstagramProfileSnapshot> {
  const errors: string[] = [];

  for (const base of mirrors) {
    const host = base.replace(/^https?:\/\//, '');
    try {
      const url = `${base.replace(/\/$/, '')}/${encodeURIComponent(username)}/`;
      const html = await fetchText(url, {
        headers: { Accept: 'text/html,application/xhtml+xml' },
        useSocialProxy: false,
        useInstagramSession: false,
      });
      const profile = parseProfileFromImginnHtml(username, html);
      if (profile?.latestShortcode || profile?.avatarUrl) return profile;
      errors.push(`${host} empty`);
    } catch (err) {
      errors.push(`${host}: ${(err as Error).message}`);
    }
  }

  throw new Error(`imginn mirrors failed — ${errors.join(' | ')}`);
}
