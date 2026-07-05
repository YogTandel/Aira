import {
  ContainerBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';
import { findCalendarMarkerIndex } from '@/f1/currentGp';
import { flagForCountry } from '@/f1/countryFlags';
import { sessionUnix } from '@/f1/jolpicaClient';
import type { F1Race } from '@/f1/types';

export function buildCalendarUI(year: number, races: F1Race[]) {
  const marker = findCalendarMarkerIndex(races);
  const lines: string[] = [];

  races.forEach((race, i) => {
    if (i === marker) {
      lines.push(`⬇️ Today's Grand Prix ⬇️`);
    }
    const flag = flagForCountry(race.country);
    const unix = sessionUnix(race.date, race.time);
    const date = unix ? `<t:${unix}:D>` : race.date;
    lines.push(`${i + 1}. ${flag} ${race.raceName}, ${date}`);
  });

  return new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`🗓️ **The ${year} F1 Grand Prix calendar:**`),
      new TextDisplayBuilder().setContent(lines.join('\n')),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `ℹ️ Times are based on the system's timezone.\n🖱️ Click/hover the date to see the time`,
      ),
    );
}
