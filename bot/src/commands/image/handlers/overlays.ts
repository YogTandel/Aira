import {
  drawSpeechBubble,
  drawVignette,
  drawWatermark,
  type WatermarkType,
} from '@/commands/image/utils/canvasText';
import { ensureOutputSize } from '@/commands/image/utils/sharpPipeline';

export async function speechbubble(input: Buffer, text?: string): Promise<Buffer> {
  return ensureOutputSize(await drawSpeechBubble(input, text));
}

export async function vignette(input: Buffer): Promise<Buffer> {
  return ensureOutputSize(await drawVignette(input));
}

export async function watermark(input: Buffer, type: WatermarkType): Promise<Buffer> {
  return ensureOutputSize(await drawWatermark(input, type));
}

export const OVERLAY_HANDLERS = {
  speechbubble,
  vignette,
  watermark,
} as const;

export type OverlayName = keyof typeof OVERLAY_HANDLERS;
export type { WatermarkType };
