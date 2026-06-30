import { createRequire } from 'node:module';
import path from 'node:path';

import { createCanvas, loadImage } from '@napi-rs/canvas';
import { cropImage } from 'cropify';
import { GlobalFonts, initializeFonts } from 'musicard';

const require = createRequire(import.meta.url);
const musicardRoot = path.dirname(require.resolve('musicard/package.json'));
const generateSvg = require(path.join(musicardRoot, 'dist/Functions/GenerateSvg.js')).default as (
  svg: string,
) => string;
const { MeltBS } = require(path.join(musicardRoot, 'dist/Theme/BaseStructure.js')) as {
  MeltBS: (options: Record<string, unknown>) => string;
};

import { FALLBACK_ART, normalizeAlbumArt } from '@/music/albumArt';
import { fitCanvasText } from '@/music/canvasText';
import { getMeltPalette, type MeltPalette } from '@/music/cardPalettes';
import type { MusicCardMode } from '@/music/themes';

const CANVAS_W = 1415;
const CANVAS_H = 477;
const PANEL_MARGIN = 28;
const PANEL_RADIUS = 118;
/** Right edge for title/artist text (before time labels). */
const TEXT_RIGHT = 1195;
const TITLE_X = 634;
const ARTIST_X = 634;
const ARTIST_X_EXPLICIT = 695;

export type MeltBlurInput = {
  trackName: string;
  artistName: string;
  albumArt: string;
  isExplicit?: boolean;
  timeStart: string;
  timeEnd: string;
  progressBar: number;
  volumeBar: number;
};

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
  try {
    return await loadImage(
      await cropImage({
        imagePath: source,
        width: 397,
        height: 397,
        borderRadius: 110,
      }),
    );
  } catch {
    return await loadImage(
      await cropImage({
        imagePath: fallback,
        width: 397,
        height: 397,
        borderRadius: 110,
      }),
    );
  }
}

async function loadBlurBackground(source: string, fallback: string) {
  try {
    return await loadImage(
      await cropImage({
        imagePath: source,
        width: CANVAS_W,
        height: CANVAS_H,
        borderRadius: 140,
      }),
    );
  } catch {
    return await loadImage(
      await cropImage({
        imagePath: fallback,
        width: CANVAS_W,
        height: CANVAS_H,
        borderRadius: 140,
      }),
    );
  }
}

async function loadMeltStructure(input: MeltBlurInput, palette: MeltPalette) {
  const svg = generateSvg(
    MeltBS({
      isExplicit: input.isExplicit ?? false,
      progressBar: input.progressBar,
      volumeBar: input.volumeBar,
      progressBarStyle: { barColor: palette.barColor, barColorDuo: true },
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

  const palette = getMeltPalette(mode);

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

  ctx.font = `25px ${GlobalFonts}`;
  ctx.fillStyle = palette.time;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(input.timeStart, 634, 340);
  ctx.textAlign = 'right';
  ctx.fillText(input.timeEnd, 1215, 340);
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';

  return cropImage({
    imagePath: canvas.toBuffer('image/png'),
    width: CANVAS_W,
    height: CANVAS_H,
    borderRadius: 140,
  });
}

export const MELT_CARD_WIDTH = CANVAS_W;
export const MELT_CARD_HEIGHT = CANVAS_H;
