import sharp from 'sharp';
import { MAX_OUTPUT_SIDE } from '@/commands/image/utils/limits';

/** Normalize input: first frame of animated images, cap dimensions, PNG buffer. */
export async function toWorkingPng(input: Buffer): Promise<Buffer> {
  let pipeline = sharp(input, { animated: false, pages: 1 }).rotate();
  const meta = await pipeline.metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (w > MAX_OUTPUT_SIDE || h > MAX_OUTPUT_SIDE) {
    pipeline = sharp(input, { animated: false, pages: 1 })
      .rotate()
      .resize({
        width: MAX_OUTPUT_SIDE,
        height: MAX_OUTPUT_SIDE,
        fit: 'inside',
        withoutEnlargement: true,
      });
  }
  return pipeline.png().toBuffer();
}

export async function ensureOutputSize(input: Buffer): Promise<Buffer> {
  const meta = await sharp(input).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  if (w <= MAX_OUTPUT_SIDE && h <= MAX_OUTPUT_SIDE) return input;
  return sharp(input)
    .resize({
      width: MAX_OUTPUT_SIDE,
      height: MAX_OUTPUT_SIDE,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .png()
    .toBuffer();
}

export function sharpFrom(input: Buffer) {
  return sharp(input, { animated: false, pages: 1 }).rotate();
}
