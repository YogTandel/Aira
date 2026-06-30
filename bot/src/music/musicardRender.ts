import {
  Bloom,
  Calm,
  Drift,
  Ease,
  Haze,
  initializeFonts,
  Melt,
} from 'musicard';
import sharp from 'sharp';

import { FALLBACK_ART, normalizeAlbumArt } from '@/music/albumArt';
import { getThemeRenderOptions } from '@/music/cardPalettes';
import { renderMeltBlurCard } from '@/music/renderMeltBlur';
import {
  DEFAULT_MUSIC_CARD_MODE,
  DEFAULT_MUSIC_THEME,
  type MusicCardMode,
  type MusicTheme,
} from '@/music/themes';

const CARD_WIDTH = 1415;
const CARD_HEIGHT = 477;
const DISPLAY_SCALE = 1;

type MusicCardInput = {
  trackName: string;
  artistName: string;
  albumArt: string;
  isExplicit?: boolean;
  timeStart: string;
  timeEnd: string;
  progressBar: number;
  volumeBar: number;
};

function clampCardLabel(text: string, max: number) {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

const THEME_RENDERERS: Record<
  MusicTheme,
  (options: Record<string, unknown>) => Promise<Buffer>
> = {
  bloom: Bloom as any,
  melt: Melt as any,
  haze: Haze as any,
  ease: Ease as any,
  drift: Drift as any,
  calm: Calm as any,
};

let fontsReady = false;

export function initMusicard() {
  if (fontsReady) return;
  initializeFonts();
  fontsReady = true;
}

async function upscaleForDisplay(buffer: Buffer) {
  if (DISPLAY_SCALE === 1) return buffer;

  return sharp(buffer)
    .resize(
      Math.round(CARD_WIDTH * DISPLAY_SCALE),
      Math.round(CARD_HEIGHT * DISPLAY_SCALE),
      { fit: 'fill' },
    )
    .png()
    .toBuffer();
}

export async function renderMusicCard(
  theme: MusicTheme,
  input: MusicCardInput,
  mode: MusicCardMode = DEFAULT_MUSIC_CARD_MODE,
) {
  initMusicard();

  const albumArt = normalizeAlbumArt(input.albumArt) || FALLBACK_ART;

  if (theme === 'melt') {
    return renderMeltBlurCard(
      {
        trackName: input.trackName,
        artistName: input.artistName,
        albumArt,
        isExplicit: input.isExplicit,
        timeStart: input.timeStart,
        timeEnd: input.timeEnd,
        progressBar: input.progressBar,
        volumeBar: input.volumeBar,
      },
      mode,
    );
  }

  const renderer = THEME_RENDERERS[theme] ?? THEME_RENDERERS[DEFAULT_MUSIC_THEME];
  const themeOptions = getThemeRenderOptions(theme, mode);

  const card = await renderer({
    trackName: clampCardLabel(input.trackName, 42),
    artistName: clampCardLabel(input.artistName, 36),
    albumArt,
    fallbackArt: FALLBACK_ART,
    isExplicit: input.isExplicit ?? false,
    timeAdjust: {
      timeStart: input.timeStart,
      timeEnd: input.timeEnd,
    },
    progressBar: input.progressBar,
    volumeBar: input.volumeBar,
    ...themeOptions,
  });

  return upscaleForDisplay(card);
}
