import { FALLBACK_ART, isValidDiscordMediaUrl } from '@/music/albumArt';

/** Hosts Discord usually can load for Components V2 thumbnails. */
function isDiscordFriendlyAvatarHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'unavatar.io' ||
    host.endsWith('.unavatar.io') ||
    host.includes('cloudinary.com') ||
    host.includes('discordapp.com') ||
    host.includes('discord.com') ||
    host.includes('imgur.com') ||
    host.includes('i.imgur.com')
  );
}

/**
 * Instagram CDN (fbcdn / cdninstagram) usually fails as Discord media accessories.
 * unavatar.io proxies the public profile pic to a Discord-loadable URL.
 */
export function instagramUnavatarUrl(username: string): string {
  const handle = username.trim().replace(/^@/, '').toLowerCase();
  return `https://unavatar.io/instagram/${encodeURIComponent(handle)}`;
}

export function isUsableDiscordAvatarUrl(value: unknown): value is string {
  if (!isValidDiscordMediaUrl(value)) return false;
  try {
    return isDiscordFriendlyAvatarHost(new URL(value).hostname);
  } catch {
    return false;
  }
}

/** Prefer a stored Discord-friendly URL; otherwise use unavatar for the handle. */
export function instagramAvatarForDiscord(
  username: string,
  preferred?: string | null,
  fallback = FALLBACK_ART,
): string {
  if (isUsableDiscordAvatarUrl(preferred)) return preferred;
  const handle = username.trim().replace(/^@/, '');
  if (!handle) return fallback;
  return instagramUnavatarUrl(handle);
}
