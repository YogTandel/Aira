import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { driverDisplayName } from '@/f1/driverMatch';
import type { F1Race, F1RaceResult } from '@/f1/types';

export function buildLastResultsUI(race: F1Race, results: F1RaceResult[]) {
  const podium = results.filter((r) => ['1', '2', '3'].includes(String(r.positionText)));
  const fastest = results.find((r) => r.FastestLap?.rank === '1');

  const lines = podium.map((r) => {
    const medal = r.positionText === '1' ? '🥇' : r.positionText === '2' ? '🥈' : '🥉';
    return `${medal} P${r.positionText} — ${driverDisplayName(r.driver)} (${r.constructor.name})`;
  });

  if (fastest?.FastestLap?.Time?.time) {
    lines.push(
      ``,
      `⚡ **Fastest lap:** ${driverDisplayName(fastest.driver)} — \`${fastest.FastestLap.Time.time}\``,
    );
  }

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`🏁 **${race.raceName}** (R${race.round})`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> No results yet.'),
  );
}
