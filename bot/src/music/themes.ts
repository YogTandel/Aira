export const MUSIC_THEMES = ['melt', 'bloom', 'haze', 'ease', 'drift', 'calm'] as const;

export type MusicTheme = (typeof MUSIC_THEMES)[number];

export const MUSIC_CARD_MODES = ['light', 'dark'] as const;

export type MusicCardMode = (typeof MUSIC_CARD_MODES)[number];

export const DEFAULT_MUSIC_THEME: MusicTheme = 'melt';
export const DEFAULT_MUSIC_CARD_MODE: MusicCardMode = 'dark';

export function isValidMusicTheme(value: string): value is MusicTheme {
  return (MUSIC_THEMES as readonly string[]).includes(value);
}

export function isValidMusicCardMode(value: string): value is MusicCardMode {
  return (MUSIC_CARD_MODES as readonly string[]).includes(value);
}

export function formatThemeLabel(theme: MusicTheme) {
  return theme.charAt(0).toUpperCase() + theme.slice(1);
}

export function formatModeLabel(mode: MusicCardMode) {
  return mode.charAt(0).toUpperCase() + mode.slice(1);
}

/** Themes that draw a volume bar on the musicard (must refresh on volume change). */
export function themeShowsVolumeBar(theme: MusicTheme) {
  return theme === 'melt' || theme === 'ease';
}
