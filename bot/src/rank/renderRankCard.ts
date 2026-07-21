import { createCanvas } from '@napi-rs/canvas';

import { drawCircularAvatar, drawRoundedRect } from '@/utils/canvasHelpers';

const W = 900;
const H = 260;
const PAD = 24;
const AVATAR_SIZE = 96;

export type RankCardInput = {
  username: string;
  displayName: string;
  avatarURL: string;
  level: number;
  xp: number;
  xpNeeded: number;
  xpTotal: number;
  rankPosition?: number | null;
};

export async function renderRankCard(input: RankCardInput): Promise<Buffer> {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#23272a';
  ctx.fillRect(0, 0, W, H);

  const avatarCenterX = PAD + AVATAR_SIZE / 2;
  const avatarCenterY = H / 2;

  await drawCircularAvatar(
    ctx,
    input.avatarURL,
    avatarCenterX,
    avatarCenterY,
    AVATAR_SIZE,
    input.username.charAt(0),
  );

  const infoX = PAD + AVATAR_SIZE + 28;
  const infoWidth = W - infoX - PAD;

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px sans-serif';
  ctx.fillText(input.displayName, infoX, 66);

  const levelText = `LEVEL ${input.level}`;
  ctx.font = '700 22px sans-serif';
  const levelWidth = ctx.measureText(levelText).width;
  ctx.fillStyle = '#57f287';
  ctx.fillText(levelText, infoX + infoWidth - levelWidth, 66);

  if (input.rankPosition) {
    ctx.fillStyle = '#b9bbbe';
    ctx.font = '500 16px sans-serif';
    ctx.fillText(`Rank #${input.rankPosition}`, infoX, 92);
  }

  // Progress bar
  const barY = 112;
  const barH = 28;
  const percent = input.xpNeeded > 0 ? Math.min(1, input.xp / input.xpNeeded) : 0;

  ctx.fillStyle = '#40444b';
  drawRoundedRect(ctx, infoX, barY, infoWidth, barH, 14);
  ctx.fill();

  if (percent > 0) {
    const gradient = ctx.createLinearGradient(infoX, 0, infoX + infoWidth, 0);
    gradient.addColorStop(0, '#5865f2');
    gradient.addColorStop(1, '#eb459e');
    ctx.fillStyle = gradient;
    drawRoundedRect(ctx, infoX, barY, Math.max(barH, infoWidth * percent), barH, 14);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${input.xp.toLocaleString()} / ${input.xpNeeded.toLocaleString()} XP`,
    infoX + infoWidth / 2,
    barY + barH / 2 + 5,
  );
  ctx.textAlign = 'left';

  // Stats row
  ctx.font = '500 15px sans-serif';
  ctx.fillStyle = '#b9bbbe';
  ctx.fillText(
    `${Math.max(0, input.xpNeeded - input.xp).toLocaleString()} XP to next level`,
    infoX,
    barY + barH + 30,
  );

  const totalText = `${input.xpTotal.toLocaleString()} total XP`;
  const totalWidth = ctx.measureText(totalText).width;
  ctx.fillText(totalText, infoX + infoWidth - totalWidth, barY + barH + 30);

  return canvas.toBuffer('image/png');
}
