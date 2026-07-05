import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import type { F1PredictionRow } from '@/commands/f1/db/f1PredictionDb';

export function buildPredictionResultsUI(
  raceName: string,
  rows: F1PredictionRow[],
  podium: string[],
) {
  const sorted = [...rows].sort((a, b) => b.points - a.points);
  const top = sorted.slice(0, 10);

  const lines = top.map((r, i) => {
    const nailed: string[] = [];
    if (r.p1DriverId && podium[0] === r.p1DriverId) nailed.push('P1');
    if (r.p2DriverId && podium[1] === r.p2DriverId) nailed.push('P2');
    if (r.p3DriverId && podium[2] === r.p3DriverId) nailed.push('P3');
    const bonus = nailed.length ? ` · nailed ${nailed.join(', ')}` : '';
    return `**${i + 1}.** <@${r.userId}> — **${r.points}** pts${bonus}`;
  });

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`🏆 **Prediction results — ${raceName}**`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> No scored predictions.'),
  );
}
