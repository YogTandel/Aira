import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export type LeaderboardEntry = { userId: string; money: number; bank: number };

export function buildLeaderboardUI(entries: LeaderboardEntry[]) {
  const lines = entries.length
    ? entries
        .map((row, i) => `**${i + 1}.** <@${row.userId}> — **${(row.money + row.bank).toLocaleString()}** coins`)
        .join('\n')
    : '> No economy data yet.';

  const content = [`${icons.economy} **Economy Leaderboard**`, ``, lines].join('\n');

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(content),
  );
}
