import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export type RankLeaderboardEntry = { userId: string; level: number; xpTotal: number };

export function buildLeaderboardUI(entries: RankLeaderboardEntry[]) {
  const lines = entries.length
    ? entries
        .map(
          (row, i) =>
            `**${i + 1}.** <@${row.userId}> — Level **${row.level}** (${row.xpTotal.toLocaleString()} XP)`,
        )
        .join('\n')
    : '> No rank data yet.';

  const content = [`${icons.rank} **Rank Leaderboard**`, ``, lines].join('\n');

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );
}
