import sharp from 'sharp';
import imghash from 'imghash';
import { HASH_BITS, MAX_IMAGE_BYTES } from './constants';

export async function downloadImageBuffer(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
    if (!res.ok) return null;
    const len = Number(res.headers.get('content-length') || 0);
    if (len > MAX_IMAGE_BYTES) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength > MAX_IMAGE_BYTES) return null;
    return buf;
  } catch {
    return null;
  }
}

/** Resize for stable hashing, then compute blockhash via imghash. */
export async function computePhash(imageBuffer: Buffer): Promise<string | null> {
  try {
    const resized = await sharp(imageBuffer)
      .rotate()
      .resize(256, 256, { fit: 'inside', withoutEnlargement: false })
      .jpeg({ quality: 90 })
      .toBuffer();
    return await imghash.hash(resized, HASH_BITS);
  } catch {
    return null;
  }
}

export function hammingDistanceHex(a: string, b: string): number {
  if (!a || !b) return Number.MAX_SAFE_INTEGER;
  const binA = hexToBinary(a);
  const binB = hexToBinary(b);
  const len = Math.max(binA.length, binB.length);
  const padA = binA.padStart(len, '0');
  const padB = binB.padStart(len, '0');
  let dist = 0;
  for (let i = 0; i < len; i++) {
    if (padA[i] !== padB[i]) dist++;
  }
  return dist;
}

function hexToBinary(hex: string): string {
  return hex
    .toLowerCase()
    .replace(/[^0-9a-f]/g, '')
    .split('')
    .map((c) => Number.parseInt(c, 16).toString(2).padStart(4, '0'))
    .join('');
}
