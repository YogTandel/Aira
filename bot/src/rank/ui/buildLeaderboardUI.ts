import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export type RankLeaderboardEntry = { userId: string; level: number; xpTotal: number };

export function buildLeaderboardLines(entries: RankLeaderboardEntry[], startRank = 1): string {
  return entries
    .map(
      (row, i) =>
        `**${startRank + i}.** <@${row.userId}> — Level **${row.level}** (${row.xpTotal.toLocaleString()} XP)`,
    )
    .join('\n');
}

/** Fallback text-only leaderboard, used when there's no data (or the podium card can't be rendered). */
export function buildLeaderboardUI(entries: RankLeaderboardEntry[]) {
  const lines = entries.length ? buildLeaderboardLines(entries) : '> No rank data yet.';
  const content = [`${icons.rank} **Rank Leaderboard**`, ``, lines].join('\n');

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );
}
