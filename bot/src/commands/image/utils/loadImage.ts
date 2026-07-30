import dns from 'node:dns/promises';
import net from 'node:net';
import { getChainImage } from '@/commands/image/utils/imageChainCache';
import { FETCH_TIMEOUT_MS, MAX_INPUT_BYTES } from '@/commands/image/utils/limits';
import { toWorkingPng } from '@/commands/image/utils/sharpPipeline';

const IMAGE_EXT = /\.(png|jpe?g|webp|gif|bmp)(\?.*)?$/i;
const CONTENT_TYPES = /^(image\/(png|jpeg|jpg|webp|gif|bmp)|application\/octet-stream)/i;

export class ImageLoadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImageLoadError';
  }
}

function isPrivateIp(ip: string): boolean {
  if (ip === '::1' || ip === '0.0.0.0') return true;
  if (ip.startsWith('fe80:') || ip.startsWith('fc') || ip.startsWith('fd')) return true;
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return false;
  const [a, b] = parts as [number, number, number, number];
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 0) return true;
  return false;
}

async function assertSafeUrl(raw: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ImageLoadError('That link is not a valid URL.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ImageLoadError('Only http(s) image links are allowed.');
  }
  const host = url.hostname;
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new ImageLoadError('That host is not allowed.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new ImageLoadError('That host is not allowed.');
    return url;
  }
  let records: { address: string }[];
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new ImageLoadError('Could not resolve that image URL.');
  }
  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new ImageLoadError('That host is not allowed.');
  }
  return url;
}

async function fetchImageBuffer(urlStr: string): Promise<Buffer> {
  const url = await assertSafeUrl(urlStr);
  const res = await fetch(url.toString(), {
    redirect: 'follow',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { 'User-Agent': 'AiraBot/1.0 (image)' },
  });
  if (!res.ok) throw new ImageLoadError(`Failed to download image (HTTP ${res.status}).`);
  const len = Number(res.headers.get('content-length') || 0);
  if (len > MAX_INPUT_BYTES) throw new ImageLoadError('Image is too large (max 8MB).');
  const type = res.headers.get('content-type') || '';
  if (type && !CONTENT_TYPES.test(type) && !IMAGE_EXT.test(url.pathname)) {
    throw new ImageLoadError('URL does not look like an image.');
  }
  const ab = await res.arrayBuffer();
  if (ab.byteLength > MAX_INPUT_BYTES) throw new ImageLoadError('Image is too large (max 8MB).');
  if (ab.byteLength < 32) throw new ImageLoadError('Downloaded file is empty or invalid.');
  return Buffer.from(ab);
}

async function bufferFromAttachment(att: {
  url: string;
  size?: number;
  contentType?: string | null;
  name?: string | null;
}): Promise<Buffer> {
  if (att.size && att.size > MAX_INPUT_BYTES) {
    throw new ImageLoadError('Image is too large (max 8MB).');
  }
  const type = att.contentType || '';
  const name = att.name || '';
  if (type && !type.startsWith('image/') && !IMAGE_EXT.test(name)) {
    throw new ImageLoadError('Attachment is not an image.');
  }
  return fetchImageBuffer(att.url);
}

function firstImageAttachment(message: any): any | null {
  const atts = [...(message?.attachments?.values?.() ?? message?.attachments ?? [])];
  for (const att of atts) {
    const type = att.contentType || '';
    const name = att.name || att.url || '';
    if (type.startsWith('image/') || IMAGE_EXT.test(name)) return att;
  }
  return null;
}

function imageUrlFromEmbeds(message: any): string | null {
  const embeds = message?.embeds ?? [];
  for (const emb of embeds) {
    if (emb.image?.url) return emb.image.url;
    if (emb.thumbnail?.url) return emb.thumbnail.url;
  }
  return null;
}

function extractUrlFromText(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/https?:\/\/\S+/i);
  return match?.[0]?.replace(/[>\])},.]+$/, '') ?? null;
}

export type ImageSourceOptions = {
  attachment?: any | null;
  link?: string | null;
  message?: any;
  userId: string;
  /** When true, skip channel history scan (already checked). */
  skipChannelScan?: boolean;
};

/**
 * Resolve an image buffer using esmBot-style priority:
 * attachment → link option → reply → current message → channel scan → chain cache
 */
export async function loadImageBuffer(opts: ImageSourceOptions): Promise<Buffer> {
  let raw: Buffer | null = null;

  if (opts.attachment) {
    raw = await bufferFromAttachment(opts.attachment);
  } else if (opts.link?.trim()) {
    raw = await fetchImageBuffer(opts.link.trim());
  } else if (opts.message) {
    const msg = opts.message;

    // Reply target
    const ref = msg.reference?.messageId;
    if (ref) {
      try {
        const replied = await msg.channel.messages.fetch(ref);
        const att = firstImageAttachment(replied);
        if (att) raw = await bufferFromAttachment(att);
        else {
          const embUrl = imageUrlFromEmbeds(replied);
          if (embUrl) raw = await fetchImageBuffer(embUrl);
        }
      } catch {
        /* ignore missing reply */
      }
    }

    // Current message attachments / embeds / URLs
    if (!raw) {
      const att = firstImageAttachment(msg);
      if (att) raw = await bufferFromAttachment(att);
    }
    if (!raw) {
      const embUrl = imageUrlFromEmbeds(msg);
      if (embUrl) raw = await fetchImageBuffer(embUrl);
    }
    if (!raw) {
      const url = extractUrlFromText(msg.content);
      if (url) raw = await fetchImageBuffer(url);
    }

    // Recent channel messages
    if (!raw && !opts.skipChannelScan && msg.channel?.messages?.fetch) {
      try {
        const recent = await msg.channel.messages.fetch({ limit: 10 });
        for (const m of recent.values()) {
          if (m.id === msg.id) continue;
          const att = firstImageAttachment(m);
          if (att) {
            raw = await bufferFromAttachment(att);
            break;
          }
          const embUrl = imageUrlFromEmbeds(m);
          if (embUrl) {
            raw = await fetchImageBuffer(embUrl);
            break;
          }
        }
      } catch {
        /* ignore */
      }
    }
  }

  // Chain cache (last bot output for this user)
  if (!raw) {
    const chained = getChainImage(opts.userId);
    if (chained) raw = chained;
  }

  if (!raw) {
    throw new ImageLoadError(
      'No image found. Attach one, pass a link, reply to an image, or run another `/image` command first.',
    );
  }

  try {
    return await toWorkingPng(raw);
  } catch {
    throw new ImageLoadError('Could not decode that image.');
  }
}
