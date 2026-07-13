import { createCanvas } from '@napi-rs/canvas';

import { fitCanvasText } from '@/music/canvasText';

const W = 800;
const H = 350;
const HEADER_H = 88;
const PAD = 28;
const GAP = 16;
const CELL_H = 88;

export type TranscriptCardInput = {
  openedBy: string;
  claimedBy: string;
  ticketId: string;
  stats: string;
  serverName: string;
  generatedAt?: Date;
};

function drawRoundedRect(
  ctx: ReturnType<ReturnType<typeof createCanvas>['getContext']>,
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

function formatGeneratedAt(date: Date) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  return `Generated on ${y}-${m}-${d} ${hh}:${mm} UTC`;
}

function drawStatCell(
  ctx: ReturnType<ReturnType<typeof createCanvas>['getContext']>,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  label: string,
  value: string,
) {
  ctx.fillStyle = '#2b2d31';
  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.fillRect(x, y + 10, 4, h - 20);

  ctx.fillStyle = '#b5bac1';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(label, x + 18, y + 28);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 26px sans-serif';
  ctx.fillText(fitCanvasText(ctx, value, w - 36), x + 18, y + 62);
}

/** 800×350 summary card matching the ClipWave-style transcript panel. */
export function renderTranscriptCard(input: TranscriptCardInput): Buffer {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const generatedAt = input.generatedAt ?? new Date();

  ctx.fillStyle = '#1e1f22';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#5865f2';
  ctx.fillRect(0, 0, W, HEADER_H);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px sans-serif';
  ctx.fillText('Ticket Transcript', PAD, 42);

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '500 14px sans-serif';
  ctx.fillText(formatGeneratedAt(generatedAt), PAD, 68);

  const cellW = (W - PAD * 2 - GAP) / 2;
  const gridY = HEADER_H + PAD;

  drawStatCell(ctx, PAD, gridY, cellW, CELL_H, '#5865f2', 'OPENED BY', input.openedBy);
  drawStatCell(
    ctx,
    PAD + cellW + GAP,
    gridY,
    cellW,
    CELL_H,
    '#fee75c',
    'CLAIMED BY',
    input.claimedBy,
  );
  drawStatCell(
    ctx,
    PAD,
    gridY + CELL_H + GAP,
    cellW,
    CELL_H,
    '#ed4245',
    'TICKET ID',
    `#${input.ticketId}`,
  );
  drawStatCell(
    ctx,
    PAD + cellW + GAP,
    gridY + CELL_H + GAP,
    cellW,
    CELL_H,
    '#57f287',
    'STATISTICS',
    input.stats,
  );

  ctx.fillStyle = '#949ba4';
  ctx.font = '500 13px sans-serif';
  ctx.fillText(`Server: ${fitCanvasText(ctx, input.serverName, 360)}`, PAD, H - 18);
  const footerRight = 'Secure Log System';
  const rightWidth = ctx.measureText(footerRight).width;
  ctx.fillText(footerRight, W - PAD - rightWidth, H - 18);

  return canvas.toBuffer('image/png');
}
