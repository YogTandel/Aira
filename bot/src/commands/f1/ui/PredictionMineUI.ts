import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import type { F1PredictionRow } from '@/commands/f1/db/f1PredictionDb';

export function buildPredictionMineUI(row: F1PredictionRow, raceName: string, hidden: boolean) {
  if (hidden) {
    return new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `🔒 **Your prediction for ${raceName} is saved.**\n> Picks stay hidden until predictions close.`,
      ),
    );
  }

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`📋 **Your picks — ${raceName}**`),
    new TextDisplayBuilder().setContent(
      [
        `**P1:** ${row.p1}`,
        `**P2:** ${row.p2}`,
        `**P3:** ${row.p3}`,
        `**Super hit:** ${row.superHit}`,
        `**Super flop:** ${row.superFlop}`,
        `**Wild:** ${row.wild}`,
        row.scoredAt ? `\n**Points:** ${row.points}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    ),
  );
}

export function buildPredictionListUI(
  raceName: string,
  rows: F1PredictionRow[],
  hidden: boolean,
) {
  if (hidden) {
    return new ContainerBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `🔒 **${rows.length} prediction(s) for ${raceName}**\n> Picks are hidden until an admin closes predictions.`,
      ),
    );
  }

  const lines = rows.map(
    (r) =>
      `<@${r.userId}> — P1: ${r.p1} · P2: ${r.p2} · P3: ${r.p3}${r.scoredAt ? ` · **${r.points} pts**` : ''}`,
  );

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`📋 **Predictions — ${raceName}**`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> No submissions yet.'),
  );
}
