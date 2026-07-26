import { Bloom, Calm, Drift, Ease, Haze, initializeFonts } from '@/musicard';

import { FALLBACK_ART, normalizeAlbumArt } from '@/music/albumArt';
import {
  overlayBadgesOnCard,
  type CardBadgeOverlay,
  type CardBadgeStatus,
} from '@/music/cardBadges';
import { getThemeRenderOptions } from '@/music/cardPalettes';
import { HIDDEN_PROGRESS_BAR_STYLE } from '@/music/musicardNoProgress';
import { renderMeltBlurCard } from '@/music/renderMeltBlur';
import { DEFAULT_MUSIC_CARD_MODE, type MusicCardMode, type MusicTheme } from '@/music/themes';

export type MusicCardInput = {
  trackName: string;
  artistName: string;
  albumArt: string;
  isExplicit?: boolean;
  status?: CardBadgeStatus;
  playerBadge?: string;
  durationLabel?: string;
  requestedBy?: string;
  volumeBar?: number;
  /** @deprecated progress timeline removed */
  timeStart?: string;
  timeEnd?: string;
  progressBar?: number;
};

export type { CardBadgeStatus };

const THEME_RENDERERS: Record<
  Exclude<MusicTheme, 'melt'>,
  (options: Record<string, unknown>) => Promise<Buffer>
> = {
  bloom: Bloom as (options: Record<string, unknown>) => Promise<Buffer>,
  haze: Haze as (options: Record<string, unknown>) => Promise<Buffer>,
  ease: Ease as (options: Record<string, unknown>) => Promise<Buffer>,
  drift: Drift as (options: Record<string, unknown>) => Promise<Buffer>,
  calm: Calm as (options: Record<string, unknown>) => Promise<Buffer>,
};

let fontsReady = false;

export function initMusicard() {
  if (fontsReady) return;
  initializeFonts();
  fontsReady = true;
}

function clampCardLabel(text: string, max: number) {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

function badgeOverlayFromInput(input: MusicCardInput): CardBadgeOverlay {
  return {
    status: input.status ?? 'playing',
    playerBadge: input.playerBadge,
    durationLabel: input.durationLabel,
    requestedBy: input.requestedBy,
  };
}

/**
 * Render a musicard: each theme uses its musicard-src layout.
 * Melt keeps the blurred panel variant; badges replace the progress bar.
 */
export async function renderMusicCard(
  theme: MusicTheme,
  input: MusicCardInput,
  mode: MusicCardMode = DEFAULT_MUSIC_CARD_MODE,
) {
  initMusicard();

  const albumArt = normalizeAlbumArt(input.albumArt) || FALLBACK_ART;
  const badges = badgeOverlayFromInput(input);
  const volumeBar = input.volumeBar ?? 100;

  if (theme === 'melt') {
    return renderMeltBlurCard(
      {
        trackName: input.trackName,
        artistName: input.artistName,
        albumArt,
        isExplicit: input.isExplicit,
        volumeBar,
        badges,
        theme,
      },
      mode,
    );
  }

  const renderer = THEME_RENDERERS[theme] ?? THEME_RENDERERS.bloom;
  const { backgroundColor, styleConfig } = getThemeRenderOptions(theme, mode);

  const card = await renderer({
    trackName: clampCardLabel(input.trackName, 42),
    artistName: clampCardLabel(input.artistName, 36),
    albumArt,
    fallbackArt: FALLBACK_ART,
    isExplicit: input.isExplicit ?? false,
    timeAdjust: {
      timeStart: '',
      timeEnd: '',
    },
    progressBar: 0,
    volumeBar,
    backgroundColor,
    styleConfig: {
      ...styleConfig,
      progressBarStyle: HIDDEN_PROGRESS_BAR_STYLE,
      timeStyle: { textColor: 'transparent', textItalic: false },
    },
  });

  return overlayBadgesOnCard(card, theme, mode, badges);
}
