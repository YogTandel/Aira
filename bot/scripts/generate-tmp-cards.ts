/**
 * Regenerate root tmp-cards/{light,dark}/{theme}-{idle|playing}.png
 * Run from bot/: bun run scripts/generate-tmp-cards.ts
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { shortPlayerBadge } from '@/music/cardBadges';
import { IDLE_TRACK_NAME, idlePlayHint } from '@/music/musicCardCopy';
import { renderMusicCard } from '@/music/musicardRender';
import {
  MUSIC_CARD_MODES,
  MUSIC_THEMES,
  type MusicCardMode,
  type MusicTheme,
} from '@/music/themes';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_ROOT = path.resolve(__dirname, '../../tmp-cards');

const SAMPLE_ART =
  'https://i.scdn.co/image/ab67616d0000b273e33bf4a404a7a27a8aa4d727';

async function renderOne(
  theme: MusicTheme,
  mode: MusicCardMode,
  state: 'idle' | 'playing',
) {
  if (state === 'idle') {
    return renderMusicCard(
      theme,
      {
        trackName: IDLE_TRACK_NAME,
        artistName: idlePlayHint('.'),
        albumArt: SAMPLE_ART,
        status: 'idle',
        playerBadge: shortPlayerBadge('0'),
        volumeBar: 100,
      },
      mode,
    );
  }

  return renderMusicCard(
    theme,
    {
      trackName: 'Beat It',
      artistName: 'Michael Jackson',
      albumArt: SAMPLE_ART,
      isExplicit: false,
      status: 'playing',
      durationLabel: '4:19',
      requestedBy: 'sm0kii_23',
      playerBadge: shortPlayerBadge('0'),
      volumeBar: 75,
    },
    mode,
  );
}

async function main() {
  console.log(`Writing cards → ${OUT_ROOT}`);

  for (const mode of MUSIC_CARD_MODES) {
    const dir = path.join(OUT_ROOT, mode);
    await mkdir(dir, { recursive: true });

    for (const theme of MUSIC_THEMES) {
      for (const state of ['idle', 'playing'] as const) {
        const file = path.join(dir, `${theme}-${state}.png`);
        process.stdout.write(`  ${mode}/${theme}-${state}.png … `);
        const buf = await renderOne(theme, mode, state);
        await writeFile(file, buf);
        console.log(`${buf.length} bytes`);
      }
    }
  }

  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
