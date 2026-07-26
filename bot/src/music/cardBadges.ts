import { createCanvas, type SKRSContext2D } from '@napi-rs/canvas';
import { GlobalFonts } from '@/musicard';

import type { MusicCardMode, MusicTheme } from '@/music/themes';
import type { WorkerId } from '@/music/fleet/types';

export type CardBadgeStatus = 'idle' | 'playing' | 'paused';

export type CardBadgeOverlay = {
  status: CardBadgeStatus;
  playerBadge?: string;
  durationLabel?: string;
  requestedBy?: string;
};

type BadgeAlign = 'left' | 'center';

/** Where status pills sit (progress-bar slot) + top-right player chip per musicard theme. */
type ThemeBadgeLayout = {
  statusRowX: number;
  statusRowY: number;
  statusRowMaxW: number;
  statusAlign: BadgeAlign;
  playerTop: number;
  playerRightInset: number;
};

const THEME_BADGE_LAYOUTS: Record<MusicTheme, ThemeBadgeLayout> = {
  // Melt: progress @ 634,286 — tall rounded card
  melt: {
    statusRowX: 634,
    statusRowY: 286,
    statusRowMaxW: 560,
    statusAlign: 'left',
    playerTop: 58,
    playerRightInset: 64,
  },
  // Bloom: progress @ 529,303
  bloom: {
    statusRowX: 530,
    statusRowY: 300,
    statusRowMaxW: 680,
    statusAlign: 'left',
    playerTop: 58,
    playerRightInset: 64,
  },
  // Haze: left-aligned copy; progress @ 140,303
  haze: {
    statusRowX: 140,
    statusRowY: 300,
    statusRowMaxW: 720,
    statusAlign: 'left',
    playerTop: 58,
    playerRightInset: 64,
  },
  // Drift: shorter card; progress @ 482,239
  drift: {
    statusRowX: 482,
    statusRowY: 236,
    statusRowMaxW: 720,
    statusAlign: 'left',
    playerTop: 48,
    playerRightInset: 80,
  },
  // Calm: centered copy; progress @ 419,256
  calm: {
    statusRowX: 419,
    statusRowY: 252,
    statusRowMaxW: 577,
    statusAlign: 'center',
    playerTop: 48,
    playerRightInset: 90,
  },
  // Ease: compact; progress @ 377,243 (narrow slot — use space before volume)
  ease: {
    statusRowX: 377,
    statusRowY: 240,
    statusRowMaxW: 560,
    statusAlign: 'left',
    playerTop: 42,
    playerRightInset: 64,
  },
};

const BADGE_H = 40;
const BADGE_PAD_X = 16;
const BADGE_GAP = 12;

function colors(mode: MusicCardMode) {
  if (mode === 'light') {
    return {
      fill: 'rgba(17, 24, 39, 0.08)',
      text: '#111827',
      playerFill: 'rgba(37, 99, 235, 0.14)',
      playerText: '#1e3a8a',
      idleDot: '#9ca3af',
      playingDot: '#16a34a',
      pausedDot: '#d97706',
    };
  }
  return {
    fill: 'rgba(255, 255, 255, 0.10)',
    text: '#f5f5f5',
    playerFill: 'rgba(96, 165, 250, 0.22)',
    playerText: '#e0e7ff',
    idleDot: '#9ca3af',
    playingDot: '#3ddc84',
    pausedDot: '#f5c542',
  };
}

function resolveLayout(theme: string): ThemeBadgeLayout {
  const key = theme.toLowerCase() as MusicTheme;
  return THEME_BADGE_LAYOUTS[key] ?? THEME_BADGE_LAYOUTS.melt;
}

function roundRect(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function measurePill(ctx: SKRSContext2D, label: string, withDot = false) {
  ctx.font = `600 20px ${GlobalFonts}`;
  return BADGE_PAD_X * 2 + ctx.measureText(label).width + (withDot ? 24 : 0);
}

function drawPill(
  ctx: SKRSContext2D,
  x: number,
  y: number,
  label: string,
  fill: string,
  text: string,
  options?: { withDot?: boolean; dotColor?: string },
) {
  const width = measurePill(ctx, label, Boolean(options?.withDot));
  roundRect(ctx, x, y, width, BADGE_H, BADGE_H / 2);
  ctx.fillStyle = fill;
  ctx.fill();

  let textX = x + BADGE_PAD_X;
  if (options?.withDot) {
    ctx.beginPath();
    ctx.arc(textX + 6, y + BADGE_H / 2, 6, 0, Math.PI * 2);
    ctx.fillStyle = options.dotColor ?? text;
    ctx.fill();
    textX += 24;
  }

  ctx.font = `600 20px ${GlobalFonts}`;
  ctx.fillStyle = text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, textX, y + BADGE_H / 2);
  ctx.textBaseline = 'alphabetic';
  return width;
}

function statusMeta(status: CardBadgeStatus, mode: MusicCardMode) {
  const c = colors(mode);
  if (status === 'idle') return { label: 'Idle', dot: c.idleDot };
  if (status === 'paused') return { label: 'Paused', dot: c.pausedDot };
  return { label: 'Playing', dot: c.playingDot };
}

/** Short fleet player chip: Main Aira / M1 / M2 / M3 */
export function shortPlayerBadge(playerId?: WorkerId | string | null) {
  const id = String(playerId ?? '0');
  if (id === '0') return 'Main Aira';
  if (id === '1') return 'M1';
  if (id === '2') return 'M2';
  if (id === '3') return 'M3';
  return 'Aira';
}

type StatusPill = {
  label: string;
  withDot?: boolean;
  dotColor?: string;
};

export function drawBadgesOnContext(
  ctx: SKRSContext2D,
  theme: string,
  mode: MusicCardMode,
  overlay: CardBadgeOverlay,
  canvasWidth = 1415,
) {
  const c = colors(mode);
  const layout = resolveLayout(theme);
  const status = statusMeta(overlay.status, mode);

  if (overlay.playerBadge) {
    const playerW = measurePill(ctx, overlay.playerBadge);
    const playerX = Math.max(24, canvasWidth - layout.playerRightInset - playerW);
    drawPill(ctx, playerX, layout.playerTop, overlay.playerBadge, c.playerFill, c.playerText);
  }

  const pills: StatusPill[] = [{ label: status.label, withDot: true, dotColor: status.dot }];

  if (overlay.status !== 'idle' && overlay.durationLabel) {
    pills.push({ label: overlay.durationLabel });
  }

  if (overlay.status !== 'idle' && overlay.requestedBy) {
    let label = `Requested by ${overlay.requestedBy}`;
    const maxForRequester = Math.max(
      120,
      layout.statusRowMaxW -
        pills.reduce(
          (sum, p) => sum + measurePill(ctx, p.label, Boolean(p.withDot)) + BADGE_GAP,
          0,
        ),
    );
    while (measurePill(ctx, label) > maxForRequester && label.length > 16) {
      label = `${label.slice(0, -2)}…`;
    }
    if (measurePill(ctx, label) <= maxForRequester) {
      pills.push({ label });
    }
  }

  const widths = pills.map((p) => measurePill(ctx, p.label, Boolean(p.withDot)));
  const totalW = widths.reduce((a, b) => a + b, 0) + BADGE_GAP * Math.max(0, pills.length - 1);

  let x =
    layout.statusAlign === 'center'
      ? layout.statusRowX + Math.max(0, (layout.statusRowMaxW - totalW) / 2)
      : layout.statusRowX;
  const maxRight = layout.statusRowX + layout.statusRowMaxW;

  for (let i = 0; i < pills.length; i++) {
    const pill = pills[i]!;
    const w = widths[i]!;
    if (x + w > maxRight + 1) break;
    x +=
      drawPill(ctx, x, layout.statusRowY, pill.label, c.fill, c.text, {
        withDot: pill.withDot,
        dotColor: pill.dotColor,
      }) + BADGE_GAP;
  }
}

/** Composite rounded badge pills onto an already-rendered musicard PNG. */
export async function overlayBadgesOnCard(
  card: Buffer,
  theme: string,
  mode: MusicCardMode,
  overlay: CardBadgeOverlay,
): Promise<Buffer> {
  const { loadImage } = await import('@napi-rs/canvas');
  const image = await loadImage(card);
  const canvas = createCanvas(image.width, image.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  drawBadgesOnContext(ctx, theme, mode, overlay, image.width);
  return canvas.toBuffer('image/png');
}
