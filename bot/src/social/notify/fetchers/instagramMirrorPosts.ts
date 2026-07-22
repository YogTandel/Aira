import {
  decodeShortcodeToTimestampMs,
  pickNewestByShortcode,
} from '@/social/notify/fetchers/instagramShortcode';
import type { InstagramProfileSnapshot } from '@/social/notify/fetchers/instagramTypes';

export type MirrorGridPost = {
  shortcode: string;
  isReel: boolean;
  caption?: string;
  thumbUrl?: string;
  timestampMs: number;
};

/** Extract posts from imginn / OGInstagram profile grids. */
export function extractMirrorGridPosts(html: string): MirrorGridPost[] {
  const byShortcode = new Map<string, MirrorGridPost>();

  for (const block of html.matchAll(/class="item"([\s\S]*?)(?=class="item"|$)/g)) {
    const chunk = block[1];
    const pathMatch = chunk.match(/href="\/(p|reel)\/([A-Za-z0-9_-]+)\/"/);
    if (!pathMatch) continue;

    const shortcode = pathMatch[2];
    const timestampMs = decodeShortcodeToTimestampMs(shortcode);
    if (timestampMs == null) continue;

    const caption = chunk.match(/<img alt="([^"]+)"/)?.[1];
    const thumbUrl =
      chunk.match(/data-srcs="([^"]+)"/)?.[1]?.split(',')[0]?.trim() ??
      chunk.match(/data-src="([^"]+)"/)?.[1];

    byShortcode.set(shortcode, {
      shortcode,
      isReel: pathMatch[1] === 'reel',
      caption,
      thumbUrl,
      timestampMs,
    });
  }

  if (byShortcode.size === 0) {
    for (const match of html.matchAll(/href="\/(p|reel)\/([A-Za-z0-9_-]+)\/"/g)) {
      const shortcode = match[2];
      if (byShortcode.has(shortcode)) continue;
      const timestampMs = decodeShortcodeToTimestampMs(shortcode);
      if (timestampMs == null) continue;
      byShortcode.set(shortcode, {
        shortcode,
        isReel: match[1] === 'reel',
        timestampMs,
      });
    }
  }

  for (const match of html.matchAll(
    /(?:instagram|oginstagram|imginn|imgsed|pixwox|anonigs)\.com\/(p|reel)\/([A-Za-z0-9_-]+)/gi,
  )) {
    const shortcode = match[2];
    if (byShortcode.has(shortcode)) continue;
    const timestampMs = decodeShortcodeToTimestampMs(shortcode);
    if (timestampMs == null) continue;
    byShortcode.set(shortcode, {
      shortcode,
      isReel: match[1].toLowerCase() === 'reel',
      timestampMs,
    });
  }

  return [...byShortcode.values()];
}

export function pickNewestMirrorPost(html: string): MirrorGridPost | null {
  return pickNewestByShortcode(extractMirrorGridPosts(html));
}

export function applyNewestPostToProfile(
  username: string,
  html: string,
  base: Omit<
    InstagramProfileSnapshot,
    'latestShortcode' | 'latestIsReel' | 'latestCaption' | 'latestThumbUrl'
  >,
): InstagramProfileSnapshot | null {
  const newest = pickNewestMirrorPost(html);
  if (!newest) return null;

  return {
    ...base,
    username,
    latestShortcode: newest.shortcode,
    latestIsReel: newest.isReel,
    latestCaption: newest.caption,
    latestThumbUrl: newest.thumbUrl,
  };
}
