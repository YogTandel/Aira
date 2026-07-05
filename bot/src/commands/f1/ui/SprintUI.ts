import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { driverDisplayName } from '@/f1/driverMatch';
import { flagForCountry } from '@/f1/countryFlags';
import type { F1Race, F1RaceResult } from '@/f1/types';

export function buildSprintUI(race: F1Race, results: F1RaceResult[]) {
  const flag = flagForCountry(race.country);
  const lines = results.map(
    (r) => `**P${r.positionText}** ${driverDisplayName(r.driver)} — ${r.constructor.name}`,
  );

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`🏁 **${flag} ${race.raceName} — Sprint**`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> No sprint results yet.'),
  );
}
