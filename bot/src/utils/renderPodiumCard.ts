import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';

import { drawCircularAvatar, drawRoundedRect } from '@/utils/canvasHelpers';

export type PodiumEntry = {
  avatarURL: string;
  username: string;
  statLine: string;
};

const W = 900;
const H = 420;

const RANK_COLORS = ['#f5c451', '#c9ccd1', '#e08a4d'];
// Classic podium arrangement left → right: 2nd, 1st, 3rd.
const PODIUM_ORDER = [1, 0, 2];
const PODIUM_HEIGHTS = [150, 210, 110];

function truncate(ctx: SKRSContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

/** Renders a gold/silver/bronze top-3 podium card. `entries` are indexed by rank (0 = 1st, 1 = 2nd, 2 = 3rd); pass `null` for missing ranks. */
export async function renderPodiumCard(
  title: string,
  entries: (PodiumEntry | null)[],
): Promise<Buffer> {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#23272a');
  bg.addColorStop(1, '#111214');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, 50);
  ctx.textAlign = 'left';

  const colWidth = 220;
  const gap = 30;
  const totalWidth = colWidth * 3 + gap * 2;
  const startX = (W - totalWidth) / 2;
  const baseY = H - 40;

  for (let col = 0; col < 3; col++) {
    const rankIndex = PODIUM_ORDER[col];
    const entry = entries[rankIndex];
    const blockHeight = PODIUM_HEIGHTS[col];
    const x = startX + col * (colWidth + gap);
    const blockY = baseY - blockHeight;
    const accent = RANK_COLORS[rankIndex];

    ctx.fillStyle = accent;
    drawRoundedRect(ctx, x, blockY, colWidth, blockHeight, 12);
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.font = '800 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`#${rankIndex + 1}`, x + colWidth / 2, blockY + blockHeight / 2 + 16);

    if (entry) {
      const avatarSize = 84;
      const avatarCenterY = blockY - avatarSize / 2 - 16;
      await drawCircularAvatar(
        ctx,
        entry.avatarURL,
        x + colWidth / 2,
        avatarCenterY,
        avatarSize,
        entry.username.charAt(0),
        accent,
      );

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 20px sans-serif';
      ctx.fillText(truncate(ctx, entry.username, colWidth - 16), x + colWidth / 2, blockY - 16);

      ctx.fillStyle = accent;
      ctx.font = '600 16px sans-serif';
      ctx.fillText(truncate(ctx, entry.statLine, colWidth - 16), x + colWidth / 2, blockY - 16 + 24);
    } else {
      ctx.fillStyle = '#72767d';
      ctx.font = '600 16px sans-serif';
      ctx.fillText('—', x + colWidth / 2, blockY - 16);
    }

    ctx.textAlign = 'left';
  }

  return canvas.toBuffer('image/png');
}
