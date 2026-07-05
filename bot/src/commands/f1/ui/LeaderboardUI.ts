import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import type { F1PredictionRow } from '@/commands/f1/db/f1PredictionDb';

type LeaderRow = {
  userId: string;
  totalPoints: number;
  racesScored: number;
};

export function buildLeaderboardUI(season: string, rows: LeaderRow[]) {
  const lines = rows.map(
    (r, i) =>
      `**${i + 1}.** <@${r.userId}> — **${r.totalPoints}** pts (${r.racesScored} race${r.racesScored === 1 ? '' : 's'})`,
  );

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`🏆 **${season} Prediction Leaderboard**`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> No scored predictions yet.'),
  );
}

export function buildRoundLeaderboardUI(raceName: string, rows: F1PredictionRow[]) {
  const sorted = [...rows].sort((a, b) => b.points - a.points);
  const lines = sorted.map(
    (r, i) => `**${i + 1}.** <@${r.userId}> — **${r.points}** pts`,
  );

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`🏁 **${raceName} — Round standings**`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> No scores yet.'),
  );
}
