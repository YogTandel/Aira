import { createCanvas, loadImage } from '@napi-rs/canvas';
import { cropImage } from 'cropify';
import { GlobalFonts, initializeFonts } from '@/musicard';
import generateSvg from '@/musicard/Functions/GenerateSvg';
import { MeltBS as rawMeltBS } from '@/musicard/Theme/BaseStructure';

import { FALLBACK_ART, loadCanvasArt, loadCanvasCover, normalizeAlbumArt } from '@/music/albumArt';
import { drawBadgesOnContext, type CardBadgeOverlay } from '@/music/cardBadges';
import { fitCanvasText } from '@/music/canvasText';
import { getMeltPalette, type MeltPalette } from '@/music/cardPalettes';
import { HIDDEN_PROGRESS_BAR_STYLE } from '@/music/musicardNoProgress';
import type { MusicCardMode, MusicTheme } from '@/music/themes';

const CANVAS_W = 1415;
const CANVAS_H = 477;
const PANEL_MARGIN = 28;
const PANEL_RADIUS = 118;
/** Leave room for top-right player badge (Main Aira / M1 / M2). */
const TEXT_RIGHT = 1120;
const TITLE_X = 634;
const ARTIST_X = 634;
const ARTIST_X_EXPLICIT = 695;

export type MeltBlurInput = {
  trackName: string;
  artistName: string;
  albumArt: string;
  isExplicit?: boolean;
  volumeBar: number;
  badges?: CardBadgeOverlay;
  theme?: MusicTheme;
};

function MeltBS(options: Record<string, unknown>) {
  return rawMeltBS(options as Parameters<typeof rawMeltBS>[0]);
}

function roundRect(
  ctx: ReturnType<ReturnType<typeof createCanvas>['getContext']>,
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

async function loadArt(source: string, fallback: string) {
  return loadCanvasArt(source, fallback, 397, 110);
}

async function loadBlurBackground(source: string, fallback: string) {
  return loadCanvasCover(source, fallback, CANVAS_W, CANVAS_H, 140);
}

async function loadMeltStructure(input: MeltBlurInput, palette: MeltPalette) {
  const svg = generateSvg(
    MeltBS({
      isExplicit: input.isExplicit ?? false,
      progressBar: 0,
      volumeBar: input.volumeBar,
      progressBarStyle: HIDDEN_PROGRESS_BAR_STYLE,
      volumeBarStyle: { barColor: palette.barColor, barColorDuo: true },
      backgroundColor: 'transparent',
      explicitColor: palette.explicitColor,
      explicitOpacity: palette.explicitOpacity,
    }),
  );

  return loadImage(svg);
}

export async function renderMeltBlurCard(
  input: MeltBlurInput,
  mode: MusicCardMode = 'dark',
): Promise<Buffer> {
  initializeFonts();

  const theme = input.theme ?? 'melt';
  const palette = getMeltPalette(mode, theme);

  const albumArt = normalizeAlbumArt(input.albumArt) || FALLBACK_ART;
  const rawTitle = input.trackName || 'Unknown Track';
  const rawArtist = input.artistName || 'Unknown Artist';
  const isExplicit = input.isExplicit ?? false;

  const canvas = createCanvas(CANVAS_W, CANVAS_H);
  const ctx = canvas.getContext('2d');

  const bg = await loadBlurBackground(albumArt, FALLBACK_ART);
  ctx.fillStyle = palette.canvasFill;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.filter = 'blur(80px) saturate(1.4)';
  ctx.drawImage(bg, -140, -140, CANVAS_W + 280, CANVAS_H + 280);
  ctx.filter = 'none';

  ctx.fillStyle = palette.blurOverlay;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  roundRect(
    ctx,
    PANEL_MARGIN,
    PANEL_MARGIN,
    CANVAS_W - PANEL_MARGIN * 2,
    CANVAS_H - PANEL_MARGIN * 2,
    PANEL_RADIUS,
  );
  ctx.fillStyle = palette.panelFill;
  ctx.fill();

  const structure = await loadMeltStructure(input, palette);
  ctx.drawImage(structure, 0, 0);

  const art = await loadArt(albumArt, FALLBACK_ART);
  ctx.drawImage(art, 40, 40, 397, 397);

  ctx.font = `800 55px ${GlobalFonts}`;
  ctx.fillStyle = palette.title;
  const trackName = fitCanvasText(ctx, rawTitle, TEXT_RIGHT - TITLE_X);
  ctx.fillText(trackName, TITLE_X, 170);

  ctx.font = `35px ${GlobalFonts}`;
  ctx.fillStyle = palette.artist;
  const artistX = isExplicit ? ARTIST_X_EXPLICIT : ARTIST_X;
  const artistName = fitCanvasText(ctx, rawArtist, TEXT_RIGHT - artistX);
  ctx.fillText(artistName, artistX, 235);

  if (input.badges) {
    drawBadgesOnContext(ctx, theme, mode, input.badges, CANVAS_W);
  }

  return cropImage({
    imagePath: canvas.toBuffer('image/png'),
    width: CANVAS_W,
    height: CANVAS_H,
    borderRadius: 140,
  });
}

export const MELT_CARD_WIDTH = CANVAS_W;
export const MELT_CARD_HEIGHT = CANVAS_H;
