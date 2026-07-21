import { loadImage, type SKRSContext2D } from '@napi-rs/canvas';

export function drawRoundedRect(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawStatCell(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  label: string,
  value: string,
) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.fillRect(x, y + 10, 4, h - 20);

  ctx.fillStyle = '#b5bac1';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(label.toUpperCase(), x + 18, y + 28);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px sans-serif';
  ctx.fillText(value, x + 18, y + 58);
}

/** Draws a circular avatar at (centerX, centerY) with the given diameter; falls back to an initial. */
export async function drawCircularAvatar(
  ctx: SKRSContext2D,
  avatarURL: string,
  centerX: number,
  centerY: number,
  size: number,
  fallbackLetter: string,
  fallbackColor = '#5865f2',
) {
  try {
    const avatar = await loadImage(avatarURL);
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatar, centerX - size / 2, centerY - size / 2, size, size);
    ctx.restore();
  } catch {
    ctx.fillStyle = fallbackColor;
    ctx.beginPath();
    ctx.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(size / 2.5)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fallbackLetter.toUpperCase(), centerX, centerY);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}

/** Wraps text into lines that fit within maxWidth, truncating with an ellipsis past maxLines. */
export function wrapCanvasText(ctx: SKRSContext2D, text: string, maxWidth: number, maxLines = 3): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);

  const truncated = words.join(' ').length > lines.join(' ').length;
  if (truncated && lines.length >= maxLines) {
    let last = lines[maxLines - 1] ?? '';
    while (last.length > 0 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[maxLines - 1] = `${last}…`;
  }

  return lines.slice(0, maxLines);
}
