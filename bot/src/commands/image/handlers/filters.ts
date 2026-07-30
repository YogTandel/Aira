import sharp from 'sharp';
import { ensureOutputSize, sharpFrom } from '@/commands/image/utils/sharpPipeline';

export async function blur(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(await sharpFrom(input).blur(5).png().toBuffer());
}

export async function sharpen(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(await sharpFrom(input).sharpen().png().toBuffer());
}

export async function flip(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(await sharpFrom(input).flip().png().toBuffer());
}

export async function flop(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(await sharpFrom(input).flop().png().toBuffer());
}

export async function invert(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(await sharpFrom(input).negate({ alpha: false }).png().toBuffer());
}

export async function grayscale(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(await sharpFrom(input).grayscale().png().toBuffer());
}

export async function sepia(input: Buffer): Promise<Buffer> {
  // Approx sepia via recomb matrix
  return ensureOutputSize(
    await sharpFrom(input)
      .recomb([
        [0.393, 0.769, 0.189],
        [0.349, 0.686, 0.168],
        [0.272, 0.534, 0.131],
      ])
      .png()
      .toBuffer(),
  );
}

export async function hue(input: Buffer, shift = 90): Promise<Buffer> {
  const deg = ((shift % 360) + 360) % 360;
  return ensureOutputSize(await sharpFrom(input).modulate({ hue: deg }).png().toBuffer());
}

export async function crop(input: Buffer): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  const w = meta.width ?? 1;
  const h = meta.height ?? 1;
  const side = Math.min(w, h);
  const left = Math.floor((w - side) / 2);
  const top = Math.floor((h - side) / 2);
  return ensureOutputSize(
    await sharpFrom(input).extract({ left, top, width: side, height: side }).png().toBuffer(),
  );
}

export async function jpeg(input: Buffer, quality = 5): Promise<Buffer> {
  const q = Math.max(1, Math.min(100, quality));
  // Output as JPEG for the meme look, then wrap as file — Discord accepts jpeg
  const jpg = await sharpFrom(input).jpeg({ quality: q, mozjpeg: true }).toBuffer();
  return jpg;
}

export async function pixelate(input: Buffer): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  const w = meta.width ?? 512;
  const h = meta.height ?? 512;
  const smallW = Math.max(8, Math.floor(w / 16));
  const smallH = Math.max(8, Math.floor(h / 16));
  return ensureOutputSize(
    await sharpFrom(input)
      .resize(smallW, smallH, { kernel: 'nearest' })
      .resize(w, h, { kernel: 'nearest' })
      .png()
      .toBuffer(),
  );
}

export async function stretch(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(
    await sharpFrom(input).resize(512, 512, { fit: 'fill' }).png().toBuffer(),
  );
}

export async function wide(input: Buffer): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  const h = meta.height ?? 512;
  const w = Math.min(2048, Math.floor((meta.width ?? 512) * 2));
  return ensureOutputSize(
    await sharpFrom(input).resize(w, h, { fit: 'fill' }).png().toBuffer(),
  );
}

export async function deepfry(input: Buffer): Promise<Buffer> {
  const fried = await sharpFrom(input)
    .modulate({ saturation: 2.2, brightness: 1.1 })
    .linear(1.4, -(128 * 0.4))
    .sharpen({ sigma: 2 })
    .jpeg({ quality: 1, mozjpeg: true })
    .toBuffer();
  // Re-encode once more for extra crunch
  return sharp(fried).jpeg({ quality: 2 }).toBuffer();
}

export async function rotate(input: Buffer, degrees = 90): Promise<Buffer> {
  const angle = ((degrees % 360) + 360) % 360;
  return ensureOutputSize(await sharpFrom(input).rotate(angle, { background: '#00000000' }).png().toBuffer());
}

export const FILTER_HANDLERS = {
  blur,
  sharpen,
  flip,
  flop,
  invert,
  grayscale,
  sepia,
  hue,
  crop,
  jpeg,
  pixelate,
  stretch,
  wide,
  deepfry,
  rotate,
} as const;

export type FilterName = keyof typeof FILTER_HANDLERS;
