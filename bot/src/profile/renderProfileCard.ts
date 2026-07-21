import { createCanvas } from '@napi-rs/canvas';

import { drawCircularAvatar, drawStatCell, wrapCanvasText } from '@/utils/canvasHelpers';

const W = 900;
const H = 460;
const PAD = 28;
const AVATAR_SIZE = 128;

export type ProfileCardInput = {
  username: string;
  displayName: string;
  avatarURL: string;
  age: number | null;
  gender: string | null;
  pronoun: string | null;
  birthday: string | null;
  description: string | null;
  level: number | null;
  balance: number | null;
};

export async function renderProfileCard(input: ProfileCardInput): Promise<Buffer> {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1e1f22');
  bg.addColorStop(1, '#2b2d31');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#5865f2';
  ctx.fillRect(0, 0, W, 6);

  // Avatar + name header
  const avatarCenterX = PAD + AVATAR_SIZE / 2;
  const avatarCenterY = PAD + 40 + AVATAR_SIZE / 2;

  await drawCircularAvatar(
    ctx,
    input.avatarURL,
    avatarCenterX,
    avatarCenterY,
    AVATAR_SIZE,
    input.username.charAt(0),
  );

  const nameX = PAD + AVATAR_SIZE + 28;
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px sans-serif';
  ctx.fillText(input.displayName, nameX, PAD + 40 + 34);

  ctx.fillStyle = '#b5bac1';
  ctx.font = '500 18px sans-serif';
  ctx.fillText(`@${input.username}`, nameX, PAD + 40 + 62);

  // Bio
  const bioY = PAD + 40 + AVATAR_SIZE + 8;
  ctx.font = '400 16px sans-serif';
  ctx.fillStyle = '#dbdee1';
  const bioLines = wrapCanvasText(ctx, input.description ?? 'No bio set.', W - PAD * 2, 2);
  bioLines.forEach((line, i) => ctx.fillText(line, PAD, bioY + i * 22));

  // Stat grid
  const gridY = bioY + 60;
  const gap = 16;
  const cellW = (W - PAD * 2 - gap * 2) / 3;
  const cellH = 84;

  const cells: Array<{ label: string; value: string; accent: string }> = [
    { label: 'Age', value: input.age !== null ? String(input.age) : 'Not set', accent: '#5865f2' },
    { label: 'Gender', value: input.gender ?? 'Not set', accent: '#eb459e' },
    { label: 'Pronouns', value: input.pronoun ?? 'Not set', accent: '#57f287' },
    { label: 'Birthday', value: input.birthday ?? 'Not set', accent: '#fee75c' },
    {
      label: 'Level',
      value: input.level !== null ? String(input.level) : 'N/A',
      accent: '#eb459e',
    },
    {
      label: 'Balance',
      value: input.balance !== null ? `${input.balance.toLocaleString()} coins` : 'N/A',
      accent: '#57f287',
    },
  ];

  cells.forEach((cell, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = PAD + col * (cellW + gap);
    const y = gridY + row * (cellH + gap);
    drawStatCell(ctx, x, y, cellW, cellH, cell.accent, cell.label, cell.value);
  });

  return canvas.toBuffer('image/png');
}
