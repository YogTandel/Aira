import { renderMusicCard } from '@/music/musicardRender';
import type { MusicCardMode, MusicTheme } from '@/music/themes';

const PREVIEW_SAMPLE = {
  trackName: 'Beat It',
  artistName: 'Michael Jackson',
  albumArt: 'https://i.scdn.co/image/ab67616d0000b273e33bf4a404a7a27a8aa4d727',
  isExplicit: false,
  timeStart: '1:24',
  timeEnd: '4:19',
  progressBar: 32,
  volumeBar: 75,
};

export async function renderThemePreview(theme: MusicTheme, mode: MusicCardMode) {
  return renderMusicCard(theme, PREVIEW_SAMPLE, mode);
}
