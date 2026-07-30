import { createCanvas, loadImage, type SKRSContext2D } from '@napi-rs/canvas';

function wrapText(ctx: SKRSContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let line = words[0]!;
  for (let i = 1; i < words.length; i++) {
    const test = `${line} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) line = test;
    else {
      lines.push(line);
      line = words[i]!;
    }
  }
  lines.push(line);
  return lines;
}

function fitFontSize(
  ctx: SKRSContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  startSize: number,
  minSize: number,
  fontFamily: string,
): { size: number; lines: string[] } {
  let size = startSize;
  while (size >= minSize) {
    ctx.font = `bold ${size}px ${fontFamily}`;
    const lines = text.split('\n').flatMap((part) => wrapText(ctx, part.trim(), maxWidth));
    const lineHeight = size * 1.15;
    if (lines.length * lineHeight <= maxHeight) return { size, lines };
    size -= 2;
  }
  ctx.font = `bold ${minSize}px ${fontFamily}`;
  return { size: minSize, lines: wrapText(ctx, text, maxWidth) };
}

function strokeFillText(
  ctx: SKRSContext2D,
  text: string,
  x: number,
  y: number,
  strokeWidth: number,
) {
  ctx.lineWidth = strokeWidth;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

/** Classic Impact-style top/bottom meme text. */
export async function drawMemeText(imageBuf: Buffer, top: string, bottom: string): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const maxW = img.width * 0.92;
  const maxH = img.height * 0.28;
  const start = Math.max(24, Math.floor(img.width / 12));
  const font = 'Impact, Arial Black, sans-serif';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';

  if (top.trim()) {
    const { size, lines } = fitFontSize(ctx, top.toUpperCase(), maxW, maxH, start, 14, font);
    ctx.font = `bold ${size}px ${font}`;
    const stroke = Math.max(2, Math.floor(size / 10));
    let y = Math.floor(img.height * 0.03);
    for (const line of lines) {
      strokeFillText(ctx, line, img.width / 2, y, stroke);
      y += size * 1.15;
    }
  }

  if (bottom.trim()) {
    const { size, lines } = fitFontSize(ctx, bottom.toUpperCase(), maxW, maxH, start, 14, font);
    ctx.font = `bold ${size}px ${font}`;
    const stroke = Math.max(2, Math.floor(size / 10));
    let y = img.height - Math.floor(img.height * 0.03) - lines.length * size * 1.15;
    for (const line of lines) {
      strokeFillText(ctx, line, img.width / 2, y, stroke);
      y += size * 1.15;
    }
  }

  return canvas.toBuffer('image/png');
}

/** White caption bar above the image. */
export async function drawCaptionBar(imageBuf: Buffer, text: string): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const pad = Math.max(16, Math.floor(img.width * 0.04));
  const fontFamily = 'Arial, Helvetica, sans-serif';
  const measure = createCanvas(1, 1).getContext('2d');
  const start = Math.max(20, Math.floor(img.width / 18));
  const { size, lines } = fitFontSize(
    measure,
    text,
    img.width - pad * 2,
    img.height * 0.4,
    start,
    14,
    fontFamily,
  );
  const barH = pad * 2 + lines.length * size * 1.25;
  const canvas = createCanvas(img.width, img.height + barH);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, img.width, barH);
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `bold ${size}px ${fontFamily}`;
  let y = pad;
  for (const line of lines) {
    ctx.fillText(line, img.width / 2, y);
    y += size * 1.25;
  }
  ctx.drawImage(img, 0, barH);
  return canvas.toBuffer('image/png');
}

/** Dark caption with optional tags (caption2). */
export async function drawCaption2(
  imageBuf: Buffer,
  text: string,
  tags?: string,
): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const pad = Math.max(14, Math.floor(img.width * 0.035));
  const fontFamily = 'Arial, Helvetica, sans-serif';
  const measure = createCanvas(1, 1).getContext('2d');
  const start = Math.max(18, Math.floor(img.width / 20));
  const { size, lines } = fitFontSize(
    measure,
    text,
    img.width - pad * 2,
    img.height * 0.35,
    start,
    12,
    fontFamily,
  );
  const tagSize = Math.max(12, Math.floor(size * 0.55));
  const tagLine = tags?.trim() ? tags.trim() : '';
  const barH = pad * 2 + lines.length * size * 1.2 + (tagLine ? tagSize + pad * 0.5 : 0);
  const canvas = createCanvas(img.width, img.height + barH);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 0, img.width, barH);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = `bold ${size}px ${fontFamily}`;
  let y = pad;
  for (const line of lines) {
    ctx.fillText(line, pad, y);
    y += size * 1.2;
  }
  if (tagLine) {
    ctx.fillStyle = '#888888';
    ctx.font = `${tagSize}px ${fontFamily}`;
    ctx.fillText(tagLine, pad, y + pad * 0.25);
  }
  ctx.drawImage(img, 0, barH);
  return canvas.toBuffer('image/png');
}

/** Black motivate poster with white border. */
export async function drawMotivate(imageBuf: Buffer, title: string, subtitle: string): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const border = Math.max(20, Math.floor(img.width * 0.06));
  const inner = Math.max(8, Math.floor(border * 0.35));
  const fontFamily = 'Georgia, Times New Roman, serif';
  const measure = createCanvas(1, 1).getContext('2d');
  const titleStart = Math.max(22, Math.floor(img.width / 14));
  const { size: titleSize, lines: titleLines } = fitFontSize(
    measure,
    title,
    img.width - border * 2,
    img.height * 0.25,
    titleStart,
    14,
    fontFamily,
  );
  const subStart = Math.max(14, Math.floor(titleSize * 0.55));
  const { size: subSize, lines: subLines } = subtitle.trim()
    ? fitFontSize(
        measure,
        subtitle,
        img.width - border * 2,
        img.height * 0.15,
        subStart,
        12,
        fontFamily,
      )
    : { size: subStart, lines: [] as string[] };

  const textBlock =
    border +
    titleLines.length * titleSize * 1.25 +
    (subLines.length ? border * 0.4 + subLines.length * subSize * 1.2 : 0) +
    border;
  const canvas = createCanvas(img.width + border * 2, img.height + border * 2 + textBlock);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2, Math.floor(border * 0.15));
  ctx.strokeRect(border - inner, border - inner, img.width + inner * 2, img.height + inner * 2);
  ctx.drawImage(img, border, border);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = `bold ${titleSize}px ${fontFamily}`;
  let y = border + img.height + border * 0.6;
  for (const line of titleLines) {
    ctx.fillText(line, canvas.width / 2, y);
    y += titleSize * 1.25;
  }
  if (subLines.length) {
    y += border * 0.25;
    ctx.font = `${subSize}px ${fontFamily}`;
    for (const line of subLines) {
      ctx.fillText(line, canvas.width / 2, y);
      y += subSize * 1.2;
    }
  }
  return canvas.toBuffer('image/png');
}

/** Yellow Snapchat-style bar across the middle. */
export async function drawSnapchat(imageBuf: Buffer, text: string): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const barH = Math.max(40, Math.floor(img.height * 0.12));
  const y0 = (img.height - barH) / 2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(0, y0, img.width, barH);
  const fontFamily = 'Arial, Helvetica, sans-serif';
  const start = Math.max(16, Math.floor(barH * 0.45));
  const { size, lines } = fitFontSize(
    ctx,
    text,
    img.width * 0.9,
    barH * 0.9,
    start,
    12,
    fontFamily,
  );
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${size}px ${fontFamily}`;
  const totalH = lines.length * size * 1.15;
  let y = img.height / 2 - totalH / 2 + size / 2;
  for (const line of lines) {
    ctx.fillText(line, img.width / 2, y);
    y += size * 1.15;
  }
  return canvas.toBuffer('image/png');
}

/** Reddit-style top bar with subreddit name. */
export async function drawReddit(imageBuf: Buffer, subreddit: string): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const name = subreddit.replace(/^r\//i, '').trim() || 'memes';
  const barH = Math.max(36, Math.floor(img.width * 0.08));
  const canvas = createCanvas(img.width, img.height + barH);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1a1a1b';
  ctx.fillRect(0, 0, img.width, barH);
  ctx.fillStyle = '#d7dadc';
  ctx.font = `bold ${Math.max(14, Math.floor(barH * 0.45))}px Arial, Helvetica, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`r/${name}`, Math.max(12, barH * 0.35), barH / 2);
  ctx.drawImage(img, 0, barH);
  return canvas.toBuffer('image/png');
}

/** Simple speech bubble overlay at the top of the image. */
export async function drawSpeechBubble(imageBuf: Buffer, text?: string): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);

  const bubbleW = img.width * 0.72;
  const bubbleH = Math.max(48, img.height * 0.18);
  const bx = (img.width - bubbleW) / 2;
  const by = img.height * 0.04;
  const r = Math.min(24, bubbleH * 0.25);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = Math.max(2, img.width * 0.004);
  roundRect(ctx, bx, by, bubbleW, bubbleH, r);
  ctx.fill();
  ctx.stroke();

  // Tail
  const tx = img.width * 0.42;
  ctx.beginPath();
  ctx.moveTo(tx, by + bubbleH - 2);
  ctx.lineTo(tx + bubbleW * 0.08, by + bubbleH - 2);
  ctx.lineTo(tx + bubbleW * 0.04, by + bubbleH + bubbleH * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (text?.trim()) {
    const fontFamily = 'Arial, Helvetica, sans-serif';
    const start = Math.max(14, Math.floor(bubbleH * 0.35));
    const { size, lines } = fitFontSize(
      ctx,
      text.trim(),
      bubbleW * 0.88,
      bubbleH * 0.8,
      start,
      10,
      fontFamily,
    );
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${size}px ${fontFamily}`;
    const totalH = lines.length * size * 1.15;
    let y = by + bubbleH / 2 - totalH / 2 + size / 2;
    for (const line of lines) {
      ctx.fillText(line, img.width / 2, y);
      y += size * 1.15;
    }
  }

  return canvas.toBuffer('image/png');
}

function roundRect(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export type WatermarkType = 'ifunny' | '9gag' | 'hypercam';

export async function drawWatermark(imageBuf: Buffer, type: WatermarkType): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);

  if (type === 'ifunny') {
    const barH = Math.max(28, Math.floor(img.height * 0.06));
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, img.height - barH, img.width, barH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(12, Math.floor(barH * 0.5))}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('IFUNNY.CO', img.width - barH * 0.4, img.height - barH / 2);
  } else if (type === '9gag') {
    const barH = Math.max(32, Math.floor(img.height * 0.07));
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, img.width, barH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.max(14, Math.floor(barH * 0.45))}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('9GAG', barH * 0.4, barH / 2);
  } else {
    // hypercam-style top banner
    const barH = Math.max(26, Math.floor(img.height * 0.055));
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(0, 0, img.width, barH);
    ctx.fillStyle = '#000000';
    ctx.font = `${Math.max(11, Math.floor(barH * 0.5))}px Tahoma, Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('HyperCam 2', barH * 0.35, barH / 2);
  }

  return canvas.toBuffer('image/png');
}

/** Radial vignette overlay. */
export async function drawVignette(imageBuf: Buffer): Promise<Buffer> {
  const img = await loadImage(imageBuf);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const cx = img.width / 2;
  const cy = img.height / 2;
  const radius = Math.hypot(cx, cy);
  const gradient = ctx.createRadialGradient(cx, cy, radius * 0.35, cx, cy, radius);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, img.width, img.height);
  return canvas.toBuffer('image/png');
}
