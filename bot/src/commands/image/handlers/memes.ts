import {
  drawCaption2,
  drawCaptionBar,
  drawMemeText,
  drawMotivate,
  drawReddit,
  drawSnapchat,
} from '@/commands/image/utils/canvasText';
import { ensureOutputSize } from '@/commands/image/utils/sharpPipeline';

function splitComma(text: string): [string, string] {
  const parts = text.split(',');
  if (parts.length === 1) return [parts[0]!.trim(), ''];
  const top = parts[0]!.trim();
  const bottom = parts.slice(1).join(',').trim();
  return [top, bottom];
}

export async function meme(input: Buffer, text: string): Promise<Buffer> {
  const [top, bottom] = splitComma(text);
  return ensureOutputSize(await drawMemeText(input, top, bottom));
}

export async function caption(input: Buffer, text: string): Promise<Buffer> {
  return ensureOutputSize(await drawCaptionBar(input, text.trim() || ' '));
}

export async function caption2(input: Buffer, text: string): Promise<Buffer> {
  // Optional tags after | : "my caption | #tag1 #tag2"
  const [body, tags] = text.split('|').map((s) => s.trim());
  return ensureOutputSize(await drawCaption2(input, body || ' ', tags));
}

export async function motivate(input: Buffer, text: string): Promise<Buffer> {
  const [title, subtitle] = splitComma(text);
  return ensureOutputSize(await drawMotivate(input, title || 'MOTIVATION', subtitle));
}

export async function snapchat(input: Buffer, text: string): Promise<Buffer> {
  return ensureOutputSize(await drawSnapchat(input, text.trim() || ' '));
}

export async function reddit(input: Buffer, text: string): Promise<Buffer> {
  return ensureOutputSize(await drawReddit(input, text.trim() || 'memes'));
}

export const MEME_HANDLERS = {
  meme,
  caption,
  caption2,
  motivate,
  snapchat,
  reddit,
} as const;

export type MemeName = keyof typeof MEME_HANDLERS;
