import { socialEmbedConfig } from '@/social/embed/config';
import { applyNewestPostToProfile } from '@/social/notify/fetchers/instagramMirrorPosts';
import { fetchText, getSocialHttpProxy } from '@/social/notify/fetchers/http';
import { unescapeJsonString } from '@/social/notify/format';
import type { InstagramProfileSnapshot } from '@/social/notify/fetchers/instagramTypes';

/** Sessionless mirrors that render public IG profiles as HTML (no Meta login). */
export const IMGINN_MIRRORS = [
  'https://imginn.com',
  'https://imgsed.com',
  'https://www.pixwox.com',
  'https://anonigs.com',
] as const;

function decodeHtmlAttr(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return unescapeJsonString(value.replace(/&amp;/g, '&').replace(/&quot;/g, '"'));
}

/** Shared HTML parse for imginn-style profile grids and OGInstagram pages. */
export function parseProfileFromMirrorHtml(
  username: string,
  html: string,
): InstagramProfileSnapshot | null {
  if (!html || html.length < 400) return null;
  if (/cf-challenge|just a moment/i.test(html) && !html.includes('/p/') && !html.includes('/reel/')) {
    return null;
  }
  if (lookLikeInstagramLoginWall(html)) return null;

  const ogTitle = html.match(/property="og:title" content="([^"]+)"/)?.[1];
  const ogDesc = html.match(/property="og:description" content="([^"]+)"/)?.[1];
  const ogImage = html.match(/property="og:image" content="([^"]+)"/)?.[1];

  let displayName = `@${username}`;
  if (ogTitle) {
    const fromTitle =
      ogTitle.match(/^([^(]+)\(@/)?.[1]?.trim() ??
      ogTitle.match(/^(.+?)\s+on Instagram/i)?.[1]?.trim();
    if (fromTitle) displayName = fromTitle;
  }

  let bio: string | undefined;
  if (ogDesc) {
    const bioMatch = ogDesc.match(/^(.+?)(?:\s+\d[\d.,]*[KMB]?\s+Followers)/i);
    bio = bioMatch?.[1]?.trim() || undefined;
  }

  const withPost = applyNewestPostToProfile(username, html, {
    username,
    displayName,
    avatarUrl: decodeHtmlAttr(ogImage),
    bio,
  });

  if (withPost?.latestShortcode) return withPost;
  if (ogImage || displayName !== `@${username}`) {
    return {
      username,
      displayName,
      avatarUrl: decodeHtmlAttr(ogImage),
      bio,
    };
  }

  return null;
}

function lookLikeInstagramLoginWall(html: string): boolean {
  const lower = html.toLowerCase();
  return (
    lower.includes('login_and_signup_page') ||
    lower.includes('"force_login"') ||
    (lower.includes('/accounts/login') &&
      !lower.includes('"shortcode"') &&
      !lower.includes('/p/') &&
      !lower.includes('/reel/'))
  );
}

export function parseProfileFromImginnHtml(
  username: string,
  html: string,
): InstagramProfileSnapshot | null {
  return parseProfileFromMirrorHtml(username, html);
}

export async function fetchViaOgInstagramProfile(
  username: string,
): Promise<InstagramProfileSnapshot> {
  const base = socialEmbedConfig.ogInstagramBaseUrl.replace(/\/$/, '');
  const url = `${base}/${encodeURIComponent(username)}/`;
  const errors: string[] = [];

  // Direct first, then WARP — datacenter IPs often get 403 on mirrors.
  for (const useSocialProxy of [false, true] as const) {
    if (useSocialProxy && !getSocialHttpProxy()) continue;
    try {
      const html = await fetchText(url, {
        headers: { Accept: 'text/html,application/xhtml+xml' },
        useSocialProxy,
        useInstagramSession: false,
      });
      const profile = parseProfileFromMirrorHtml(username, html);
      if (profile?.latestShortcode || profile?.avatarUrl) return profile;
      errors.push(useSocialProxy ? 'oginstagram empty via proxy' : 'oginstagram empty');
    } catch (err) {
      errors.push(
        useSocialProxy
          ? `oginstagram via proxy: ${(err as Error).message}`
          : `oginstagram: ${(err as Error).message}`,
      );
    }
  }

  throw new Error(errors.join(' | ') || 'oginstagram empty or login wall');
}

export async function fetchViaImginnMirrors(
  username: string,
  mirrors: readonly string[] = IMGINN_MIRRORS,
): Promise<InstagramProfileSnapshot> {
  const errors: string[] = [];

  for (const base of mirrors) {
    const host = base.replace(/^https?:\/\//, '');
    for (const useSocialProxy of [false, true] as const) {
      if (useSocialProxy && !getSocialHttpProxy()) continue;
      try {
        const url = `${base.replace(/\/$/, '')}/${encodeURIComponent(username)}/`;
        const html = await fetchText(url, {
          headers: { Accept: 'text/html,application/xhtml+xml' },
          useSocialProxy,
          useInstagramSession: false,
        });
        const profile = parseProfileFromImginnHtml(username, html);
        if (profile?.latestShortcode || profile?.avatarUrl) return profile;
        errors.push(`${host}${useSocialProxy ? ' (proxy)' : ''} empty`);
      } catch (err) {
        errors.push(`${host}${useSocialProxy ? ' (proxy)' : ''}: ${(err as Error).message}`);
      }
    }
  }

  throw new Error(`imginn mirrors failed — ${errors.join(' | ')}`);
}
