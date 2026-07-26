import type { MusicCardMode, MusicTheme } from '@/music/themes';

type StyleConfig = {
  trackStyle?: { textColor: string; textItalic?: boolean; textGlow?: boolean };
  artistStyle?: { textColor: string; textItalic?: boolean; textGlow?: boolean };
  timeStyle?: { textColor: string; textItalic?: boolean };
  progressBarStyle?: { barColor: string; barColorDuo?: boolean };
  volumeBarStyle?: { barColor: string; barColorDuo?: boolean };
  explicitStyle?: { iconColor: string; iconOpacity?: number };
};

export type ThemeRenderOptions = {
  backgroundColor: string;
  styleConfig: StyleConfig;
};

export type MeltPalette = {
  canvasFill: string;
  blurOverlay: string;
  panelFill: string;
  title: string;
  artist: string;
  time: string;
  barColor: string;
  explicitColor: string;
  explicitOpacity: number;
};

const LIGHT_STYLE: StyleConfig = {
  trackStyle: { textColor: '#111111', textItalic: false, textGlow: false },
  artistStyle: { textColor: '#444444', textItalic: false, textGlow: false },
  timeStyle: { textColor: '#666666', textItalic: false },
  progressBarStyle: { barColor: '#111111', barColorDuo: true },
  volumeBarStyle: { barColor: '#111111', barColorDuo: true },
  explicitStyle: { iconColor: '#111111', iconOpacity: 72 },
};

const DARK_STYLE: StyleConfig = {
  trackStyle: { textColor: '#f5f5f5', textItalic: false, textGlow: false },
  artistStyle: { textColor: '#b3b3b3', textItalic: false, textGlow: false },
  timeStyle: { textColor: '#8a8a8a', textItalic: false },
  progressBarStyle: { barColor: '#ffffff', barColorDuo: true },
  volumeBarStyle: { barColor: '#ffffff', barColorDuo: true },
  explicitStyle: { iconColor: '#ffffff', iconOpacity: 72 },
};

/** Solid fills for every theme × mode (non-melt cards composite over these). */
const THEME_BACKGROUNDS: Record<MusicTheme, Record<MusicCardMode, string>> = {
  melt: { light: '#f0f0f0', dark: '#050505' },
  bloom: { light: '#f5f5f5', dark: '#141414' },
  haze: { light: '#f2f2f2', dark: '#0a0a0a' },
  ease: { light: '#f4f4f4', dark: '#101010' },
  drift: { light: '#f3f3f3', dark: '#121212' },
  calm: { light: '#f4f4f4', dark: '#0e0e0e' },
};

export const MELT_PALETTES: Record<MusicCardMode, MeltPalette> = {
  dark: {
    canvasFill: '#050505',
    blurOverlay: 'rgba(0, 0, 0, 0.18)',
    panelFill: 'rgba(14, 14, 16, 0.94)',
    title: '#f5f5f5',
    artist: '#b3b3b3',
    time: '#8a8a8a',
    barColor: '#ffffff',
    explicitColor: '#ffffff',
    explicitOpacity: 0.72,
  },
  light: {
    canvasFill: '#f0f0f0',
    blurOverlay: 'rgba(255, 255, 255, 0.28)',
    panelFill: 'rgba(255, 255, 255, 0.94)',
    title: '#111111',
    artist: '#444444',
    time: '#666666',
    barColor: '#111111',
    explicitColor: '#111111',
    explicitOpacity: 0.72,
  },
};

/** Theme-tinted melt surfaces — same melt layout, different fills. */
const THEME_MELT_TINTS: Record<MusicTheme, Partial<Record<MusicCardMode, Partial<MeltPalette>>>> = {
  melt: {},
  bloom: {
    dark: { canvasFill: '#141414', panelFill: 'rgba(20, 20, 20, 0.94)' },
    light: { canvasFill: '#f5f5f5', panelFill: 'rgba(255, 255, 255, 0.96)' },
  },
  haze: {
    dark: { canvasFill: '#0a0a0a', panelFill: 'rgba(16, 16, 16, 0.94)' },
    light: { canvasFill: '#f2f2f2', panelFill: 'rgba(255, 255, 255, 0.96)' },
  },
  ease: {
    dark: { canvasFill: '#101010', panelFill: 'rgba(18, 18, 18, 0.94)' },
    light: { canvasFill: '#f4f4f4', panelFill: 'rgba(255, 255, 255, 0.96)' },
  },
  drift: {
    dark: { canvasFill: '#121212', panelFill: 'rgba(20, 20, 20, 0.94)' },
    light: { canvasFill: '#f3f3f3', panelFill: 'rgba(255, 255, 255, 0.96)' },
  },
  calm: {
    dark: { canvasFill: '#0e0e0e', panelFill: 'rgba(18, 18, 18, 0.94)' },
    light: { canvasFill: '#f4f4f4', panelFill: 'rgba(255, 255, 255, 0.96)' },
  },
};

export function getThemeBackgroundColor(theme: MusicTheme, mode: MusicCardMode) {
  return THEME_BACKGROUNDS[theme]?.[mode] ?? THEME_BACKGROUNDS.bloom[mode];
}

export function getThemeRenderOptions(theme: MusicTheme, mode: MusicCardMode): ThemeRenderOptions {
  const styleConfig = mode === 'light' ? LIGHT_STYLE : DARK_STYLE;

  return {
    backgroundColor: getThemeBackgroundColor(theme, mode),
    styleConfig,
  };
}

export function getMeltPalette(mode: MusicCardMode, theme: MusicTheme = 'melt'): MeltPalette {
  const base = MELT_PALETTES[mode];
  const tint = THEME_MELT_TINTS[theme]?.[mode] ?? {};
  return { ...base, ...tint };
}
