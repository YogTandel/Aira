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

function swapHost(url: string, newHost: string): string {
  const parsed = new URL(url);
  const base = newHost.replace(/^https?:\/\//, '').replace(/\/$/, '');
  parsed.hostname = base.split('/')[0];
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
      return `https://${fixHost}/watch?v=${id}${parsed.search}`;
    }

    if (host.endsWith('youtube.com') || host === 'music.youtube.com') {
      return swapHost(url, fixHost);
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
    if (host !== 'twitter.com' && host !== 'x.com') return null;
    return swapHost(url, socialEmbedConfig.fixers.twitter);
  } catch {
    return null;
  }
}

function rewriteTwitch(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.replace(/^www\./i, '') !== 'twitch.tv') return null;
    return swapHost(url, socialEmbedConfig.fixers.twitch);
  } catch {
    return null;
  }
}

function rewriteKick(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.replace(/^www\./i, '') !== 'kick.com') return null;
    return swapHost(url, socialEmbedConfig.fixers.kick);
  } catch {
    return null;
  }
}

function rewriteInstagram(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.replace(/^www\./i, '') !== 'instagram.com') return null;
    const base = socialEmbedConfig.ogInstagramBaseUrl.replace(/^https?:\/\//, '');
    parsed.hostname = base.split('/')[0];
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
