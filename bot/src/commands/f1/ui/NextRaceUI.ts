import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { flagForCountry } from '@/f1/countryFlags';
import { sessionUnix } from '@/f1/jolpicaClient';
import { F1_LOGO_URL } from '@/f1/constants';
import type { F1Race } from '@/f1/types';

export function buildNextRaceUI(race: F1Race) {
  const flag = flagForCountry(race.country);
  const unix = sessionUnix(race.date, race.time);

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`${flag} **${race.raceName}**`),
        new TextDisplayBuilder().setContent(
          [
            `> **Round:** ${race.round} · **Season:** ${race.season}`,
            `> **Circuit:** ${race.circuitName}`,
            `> **Location:** ${race.locality}, ${race.country}`,
            unix ? `> **Race:** <t:${unix}:F> (<t:${unix}:R>)` : `> **Race:** ${race.date}`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(F1_LOGO_URL)),
  );
}
