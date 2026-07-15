export const FALLBACK_ART = 'https://cdn.discordapp.com/embed/avatars/0.png';

export function normalizeAlbumArt(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (value && typeof value === 'object' && 'url' in value) {
    const url = (value as { url?: unknown }).url;
    if (typeof url === 'string') return url.trim();
  }
  return '';
}

/** Discord media accessories / embed images only accept http(s) URLs. */
export function isValidDiscordMediaUrl(value: unknown): value is string {
  const url = normalizeAlbumArt(value);
  if (!url || url.length > 2048) return false;
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      !/\s/.test(url)
    );
  } catch {
    return false;
  }
}

export function safeDiscordMediaUrl(value: unknown, fallback = FALLBACK_ART): string {
  return isValidDiscordMediaUrl(value) ? normalizeAlbumArt(value) : fallback;
}

/** Fetch remote art so canvas/cropify can load Discord attachments and custom URLs. */
export async function resolveCanvasImageSource(url: string): Promise<string | Buffer> {
  const normalized = normalizeAlbumArt(url);
  if (!normalized) throw new Error('Empty image URL');

  if (!normalized.startsWith('http')) return normalized;

  const res = await fetch(normalized, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AiraBot/1.0)' },
  });

  if (!res.ok) {
    throw new Error(`Image fetch failed (${res.status}): ${normalized}`);
  }

  return Buffer.from(await res.arrayBuffer());
}

async function cropArtSource(
  source: string | Buffer,
  width: number,
  height: number,
  borderRadius: number,
) {
  const { cropImage } = await import('cropify');
  return cropImage({ imagePath: source, width, height, borderRadius });
}

export async function loadCanvasArt(source: string, fallback: string, size: number, radius: number) {
  const { loadImage } = await import('@napi-rs/canvas');

  for (const candidate of [source, fallback]) {
    const normalized = normalizeAlbumArt(candidate);
    if (!normalized) continue;

    try {
      const resolved = normalized.startsWith('http')
        ? await resolveCanvasImageSource(normalized)
        : normalized;
      return await loadImage(await cropArtSource(resolved, size, size, radius));
    } catch {
      // try next source
    }
  }

  throw new Error('Failed to load canvas art');
}

export async function loadCanvasCover(source: string, fallback: string, width: number, height: number, radius: number) {
  const { loadImage } = await import('@napi-rs/canvas');

  for (const candidate of [source, fallback]) {
    const normalized = normalizeAlbumArt(candidate);
    if (!normalized) continue;

    try {
      const resolved = normalized.startsWith('http')
        ? await resolveCanvasImageSource(normalized)
        : normalized;
      return await loadImage(await cropArtSource(resolved, width, height, radius));
    } catch {
      // try next source
    }
  }

  throw new Error('Failed to load canvas cover');
}
