export const FALLBACK_ART = 'https://cdn.discordapp.com/embed/avatars/0.png';

export function normalizeAlbumArt(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object' && 'url' in value) {
    const url = (value as { url?: unknown }).url;
    if (typeof url === 'string') return url.trim();
  }
  return '';
}
