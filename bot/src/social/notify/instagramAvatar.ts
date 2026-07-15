import { FALLBACK_ART, isValidDiscordMediaUrl } from '@/music/albumArt';
import { socialFetch } from '@/social/notify/fetchers/http';
import { uploadImage } from '@/utils/uploader';
import { logger } from '@/utils/logger';

/** Hosts Discord Components V2 can usually load. */
function isDiscordFriendlyAvatarHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host.includes('cloudinary.com') ||
    host.includes('discordapp.com') ||
    host.includes('discord.com') ||
    host.includes('ui-avatars.com') ||
    host.includes('imgur.com') ||
    host.includes('i.imgur.com')
  );
}

/** Always Discord-loadable initials avatar (no Meta). */
export function instagramInitialsAvatarUrl(username: string): string {
  const handle = username.trim().replace(/^@/, '') || 'ig';
  const params = new URLSearchParams({
    name: handle.slice(0, 2).toUpperCase(),
    background: 'E1306C',
    color: 'ffffff',
    size: '256',
    bold: 'true',
    format: 'png',
  });
  return `https://ui-avatars.com/api/?${params.toString()}`;
}

export function isUsableDiscordAvatarUrl(value: unknown): value is string {
  if (!isValidDiscordMediaUrl(value)) return false;
  try {
    return isDiscordFriendlyAvatarHost(new URL(value).hostname);
  } catch {
    return false;
  }
}

/**
 * Sync URL for Discord thumbnails.
 * Prefer a stored Cloudinary / ui-avatars URL; otherwise initials (never a broken CDN).
 */
export function instagramAvatarForDiscord(
  username: string,
  preferred?: string | null,
  fallback = FALLBACK_ART,
): string {
  if (isUsableDiscordAvatarUrl(preferred)) return preferred;
  const handle = username.trim().replace(/^@/, '');
  if (!handle) return fallback;
  return instagramInitialsAvatarUrl(handle);
}

async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  try {
    const res = await socialFetch(url, {
      useSocialProxy: true,
      headers: { Accept: 'image/*,*/*' },
      signal: AbortSignal.timeout(4_000),
    });
    if (!res.ok) return null;
    const type = res.headers.get('content-type') || '';
    if (type && !type.startsWith('image/') && !type.includes('octet-stream')) return null;
    return Buffer.from(await res.arrayBuffer());
  } catch {
    return null;
  }
}

/**
 * Best-effort: rehost a profile image on Cloudinary so Discord can load it.
 * Falls back to initials (never throws).
 */
export async function ensureInstagramDiscordAvatar(
  username: string,
  preferred?: string | null,
): Promise<string> {
  if (isUsableDiscordAvatarUrl(preferred)) return preferred;

  const handle = username.trim().replace(/^@/, '').toLowerCase();
  if (!handle) return FALLBACK_ART;

  const candidates = [
    preferred,
    `https://unavatar.io/instagram/${encodeURIComponent(handle)}`,
  ].filter((u): u is string => Boolean(u && isValidDiscordMediaUrl(u)));

  for (const candidate of candidates) {
    // Skip hosts that already failed Discord rendering unless we rehost them.
    const buf = await fetchImageBuffer(candidate);
    if (!buf || buf.length < 200) continue;
    try {
      const hosted = await uploadImage(buf);
      return hosted;
    } catch (err) {
      logger.debug(
        `[Instagram] Cloudinary avatar upload failed for @${handle}: ${(err as Error).message}`,
      );
    }
  }

  return instagramInitialsAvatarUrl(handle);
}
