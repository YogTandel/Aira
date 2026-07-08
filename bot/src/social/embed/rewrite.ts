import { socialEmbedConfig } from '@/social/embed/config';
import {
  detectPlatform,
  PLATFORM_META,
  type SocialPlatform,
} from '@/social/embed/platforms';

export type FixedLink = {
  platform: SocialPlatform;
  originalUrl: string;
  fixedUrl: string;
  fixerName: string;
  label: string;
  authorUrl?: string;
  authorLabel?: string;
};

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'si',
  'feature',
  'igsh',
  'igshid',
  's',
  'ref_src',
  'ref_url',
]);

function stripTrackingSearch(parsed: URL, keep = new Set<string>()): void {
  for (const key of [...parsed.searchParams.keys()]) {
    if (keep.has(key)) continue;
    if (TRACKING_PARAMS.has(key) || key.startsWith('utm_')) {
      parsed.searchParams.delete(key);
    }
  }
  if (!parsed.searchParams.toString()) {
    parsed.search = '';
  }
}

function swapHost(url: string, newHost: string, keepParams = new Set<string>()): string {
  const parsed = new URL(url);
  const base = newHost.replace(/^https?:\/\//, '').replace(/\/$/, '');
  parsed.hostname = base.split('/')[0];
  parsed.protocol = 'https:';
  stripTrackingSearch(parsed, keepParams);
  return parsed.toString();
}

function rewriteYoutube(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const fixHost = socialEmbedConfig.fixers.youtube;

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (!id) return null;
      const out = new URL(`https://${fixHost}/watch`);
      out.searchParams.set('v', id);
      stripTrackingSearch(out, new Set(['v', 't', 'list', 'start']));
      return out.toString();
    }

    if (host.endsWith('youtube.com') || host === 'music.youtube.com' || host === 'm.youtube.com') {
      const shorts = parsed.pathname.match(/^\/shorts\/([\w-]{11})/);
      if (shorts) {
        const out = new URL(`https://${fixHost}/watch`);
        out.searchParams.set('v', shorts[1]);
        return out.toString();
      }
      return swapHost(url, fixHost, new Set(['v', 't', 'list', 'start', 'index']));
    }
  } catch {
    return null;
  }
  return null;
}

function rewriteTwitter(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (
      host !== 'twitter.com' &&
      host !== 'x.com' &&
      host !== 'mobile.twitter.com' &&
      host !== 'mobile.x.com'
    ) {
      return null;
    }
    return swapHost(url, socialEmbedConfig.fixers.twitter);
  } catch {
    return null;
  }
}

function rewriteTwitch(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host !== 'twitch.tv' && host !== 'm.twitch.tv' && host !== 'www.twitch.tv') {
      return null;
    }
    parsed.hostname = socialEmbedConfig.fixers.twitch.split('/')[0];
    parsed.protocol = 'https:';
    stripTrackingSearch(parsed);
    return parsed.toString();
  } catch {
    return null;
  }
}

function rewriteKick(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host !== 'kick.com' && host !== 'www.kick.com') return null;
    return swapHost(url, socialEmbedConfig.fixers.kick);
  } catch {
    return null;
  }
}

function rewriteInstagram(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host !== 'instagram.com' && host !== 'm.instagram.com') return null;

    const segments = parsed.pathname
      .split('/')
      .filter(Boolean)
      .map((segment) => (segment === 'reels' ? 'reel' : segment));

    const base = socialEmbedConfig.ogInstagramBaseUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
    parsed.hostname = base.split('/')[0];
    parsed.protocol = 'https:';
    parsed.search = '';
    parsed.hash = '';
    parsed.pathname = segments.length ? `/${segments.join('/')}/` : '/';
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractTwitterAuthor(url: string): { authorUrl?: string; authorLabel?: string } {
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts[0] === 'i' && parts[1] === 'status') return {};
    if (parts.length >= 2 && parts[1] === 'status') {
      const username = parts[0];
      return {
        authorUrl: `https://${parsed.hostname}/${username}`,
        authorLabel: username,
      };
    }
  } catch {
    // ignore
  }
  return {};
}

export function rewriteUrl(url: string): FixedLink | null {
  const platform = detectPlatform(url);
  if (!platform) return null;

  let fixedUrl: string | null = null;
  switch (platform) {
    case 'youtube':
      fixedUrl = rewriteYoutube(url);
      break;
    case 'twitter':
      fixedUrl = rewriteTwitter(url);
      break;
    case 'twitch':
      fixedUrl = rewriteTwitch(url);
      break;
    case 'kick':
      fixedUrl = rewriteKick(url);
      break;
    case 'instagram':
      fixedUrl = rewriteInstagram(url);
      break;
  }

  if (!fixedUrl) return null;

  const meta = PLATFORM_META[platform];
  const author = platform === 'twitter' ? extractTwitterAuthor(url) : {};

  return {
    platform,
    originalUrl: url,
    fixedUrl,
    fixerName: meta.fixerName,
    label: meta.label,
    ...author,
  };
}

export function rewriteUrls(urls: string[]): FixedLink[] {
  const out: FixedLink[] = [];
  for (const url of urls) {
    const fixed = rewriteUrl(url);
    if (fixed) out.push(fixed);
  }
  return out;
}
