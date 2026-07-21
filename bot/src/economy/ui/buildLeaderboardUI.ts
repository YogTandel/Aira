import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export type LeaderboardEntry = { userId: string; money: number; bank: number };

export function buildLeaderboardLines(entries: LeaderboardEntry[], startRank = 1): string {
  return entries
    .map(
      (row, i) =>
        `**${startRank + i}.** <@${row.userId}> — **${(row.money + row.bank).toLocaleString()}** coins`,
    )
    .join('\n');
}

/** Fallback text-only leaderboard, used when there's no data (or the podium card can't be rendered). */
export function buildLeaderboardUI(entries: LeaderboardEntry[]) {
  const lines = entries.length ? buildLeaderboardLines(entries) : '> No economy data yet.';
  const content = [`${icons.economy} **Economy Leaderboard**`, ``, lines].join('\n');

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );
}
