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

const URL_IN_TEXT =
  /https?:\/\/(?:www\.)?(?:youtube\.com\/[\w/?=&%.+-]+|youtu\.be\/[\w/?=&%.+-]+|music\.youtube\.com\/[\w/?=&%.+-]+|(?:twitter\.com|x\.com)\/[\w/?=&%.+-]+|twitch\.tv\/[\w/?=&%.+-]+|kick\.com\/[\w/?=&%.+-]+|instagram\.com\/[\w/?=&%.+-]+)/gi;

export function extractRawUrls(content: string): string[] {
  const matches = content.match(URL_IN_TEXT);
  if (!matches) return [];
  return [...new Set(matches.map((u) => u.replace(/[)>.,!?]+$/, '')))];
}

export function detectPlatform(url: string): SocialPlatform | null {
  try {
    const host = new URL(url).hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'youtu.be' || host.endsWith('youtube.com') || host === 'music.youtube.com') {
      return 'youtube';
    }
    if (host === 'twitter.com' || host === 'x.com') return 'twitter';
    if (host === 'twitch.tv') return 'twitch';
    if (host === 'kick.com') return 'kick';
    if (host === 'instagram.com') return 'instagram';
  } catch {
    return null;
  }
  return null;
}

export function isFixableUrl(url: string): boolean {
  return detectPlatform(url) !== null;
}
