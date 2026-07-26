import { shortPlayerBadge } from '@/music/cardBadges';
import { renderMusicCard } from '@/music/musicardRender';
import type { MusicCardMode, MusicTheme } from '@/music/themes';

const PREVIEW_SAMPLE = {
  trackName: 'Beat It',
  artistName: 'Michael Jackson',
  albumArt: 'https://i.scdn.co/image/ab67616d0000b273e33bf4a404a7a27a8aa4d727',
  isExplicit: false,
  status: 'playing' as const,
  durationLabel: '4:19',
  requestedBy: 'sm0kii_23',
  playerBadge: shortPlayerBadge('0'),
  volumeBar: 75,
};

export async function renderThemePreview(theme: MusicTheme, mode: MusicCardMode) {
  return renderMusicCard(theme, PREVIEW_SAMPLE, mode);
}
