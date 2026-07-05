import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { driverDisplayName } from '@/f1/driverMatch';
import { flagForCountry } from '@/f1/countryFlags';
import type { F1QualifyingResult, F1Race } from '@/f1/types';

export function buildGridUI(race: F1Race, results: F1QualifyingResult[]) {
  const flag = flagForCountry(race.country);
  const lines = results.map(
    (r) => `**P${r.position}** ${driverDisplayName(r.driver)} — ${r.constructor.name}`,
  );

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`🏎️ **${flag} ${race.raceName} — Starting Grid**`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> Grid not available yet.'),
  );
}
