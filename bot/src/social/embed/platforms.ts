export type SocialPlatform = 'youtube' | 'twitch' | 'twitter' | 'kick' | 'instagram';

export type PlatformMeta = {
  id: SocialPlatform;
  label: string;
  fixerName: string;
};

export const PLATFORM_META: Record<SocialPlatform, PlatformMeta> = {
  youtube: { id: 'youtube', label: 'YouTube', fixerName: 'Koutube' },
  twitch: { id: 'twitch', label: 'Twitch', fixerName: 'fxtwitch' },
  twitter: { id: 'twitter', label: 'Tweet', fixerName: 'FxTwitter' },
  kick: { id: 'kick', label: 'Kick', fixerName: 'Clkick' },
  instagram: { id: 'instagram', label: 'Instagram', fixerName: 'OGInstagram' },
};

const FIXABLE_HOSTS: Record<string, SocialPlatform> = {
  'youtu.be': 'youtube',
  'youtube.com': 'youtube',
  'music.youtube.com': 'youtube',
  'm.youtube.com': 'youtube',
  'twitter.com': 'twitter',
  'x.com': 'twitter',
  'mobile.twitter.com': 'twitter',
  'mobile.x.com': 'twitter',
  'www.twitch.tv': 'twitch',
  'twitch.tv': 'twitch',
  'm.twitch.tv': 'twitch',
  'kick.com': 'kick',
  'www.kick.com': 'kick',
  'instagram.com': 'instagram',
  'm.instagram.com': 'instagram',
};

/** Match http(s) URLs including Discord angle-bracket wrapped links. */
const URL_IN_TEXT =
  /<?https?:\/\/[^\s<>()[\]{}"']+>?|(?:^|\s)(?:www\.)?(?:instagram\.com|youtube\.com|youtu\.be|music\.youtube\.com|m\.youtube\.com|twitch\.tv|m\.twitch\.tv|kick\.com|x\.com|twitter\.com|mobile\.twitter\.com)\/[^\s<>()[\]{}"']+/gi;

function stripTrailingPunctuation(url: string): string {
  return url.replace(/[)\]}>,.;!?]+$/g, '');
}

function normalizeExtractedUrl(raw: string): string {
  let url = raw.trim();
  if (url.startsWith('<') && url.endsWith('>')) {
    url = url.slice(1, -1);
  }
  url = stripTrailingPunctuation(url);
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url.replace(/^\/*/, '')}`;
  }
  return url;
}

export function extractRawUrls(content: string): string[] {
  const matches = content.match(URL_IN_TEXT);
  if (!matches) return [];

  const urls: string[] = [];
  for (const match of matches) {
    const normalized = normalizeExtractedUrl(match);
    if (detectPlatform(normalized)) {
      urls.push(normalized);
    }
  }

  return [...new Set(urls)];
}

export function detectPlatform(url: string): SocialPlatform | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
    if (host.endsWith('youtube.com') || host === 'youtu.be' || host === 'music.youtube.com' || host === 'm.youtube.com') {
      return 'youtube';
    }
    return FIXABLE_HOSTS[host] ?? FIXABLE_HOSTS[`www.${host}`] ?? null;
  } catch {
    return null;
  }
}

export function isFixableUrl(url: string): boolean {
  return detectPlatform(url) !== null;
}
