import { LINK_WHITELIST } from './constants';

const URL_RE = /https?:\/\/\S+/gi;
const INVITE_RE = /(?:discord(?:app)?\.com\/invite|discord\.gg)\/[a-zA-Z0-9-]+/i;
const BLACKLIST_SNIPPETS = ['https://', 'http://', '.gg/'] as const;

function isWhitelisted(url: string): boolean {
  const lower = url.toLowerCase();
  return LINK_WHITELIST.some((domain) => lower.includes(domain));
}

async function isMediaLink(url: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);
    const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
    return ['image/', 'video/', 'gif'].some((type) => contentType.includes(type));
  } catch {
    return false;
  }
}

/**
 * Returns true when the message looks like advertisement (links / Discord invites)
 * and is not covered by the media/domain whitelist.
 */
export async function shouldFlagAdvertisement(content: string): Promise<boolean> {
  const contentLower = content.toLowerCase();
  if (!contentLower.trim()) return false;

  if (INVITE_RE.test(content)) return true;

  const links = content.match(URL_RE) ?? [];
  if (links.length > 0) {
    const mediaChecks = await Promise.all(links.map(isMediaLink));
    const allMedia = mediaChecks.every(Boolean);
    const anyWhitelisted = links.some(isWhitelisted);
    if (allMedia || anyWhitelisted) return false;
  }

  return BLACKLIST_SNIPPETS.some((snippet) => contentLower.includes(snippet));
}
