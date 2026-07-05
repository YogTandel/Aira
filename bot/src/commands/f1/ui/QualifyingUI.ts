import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { driverDisplayName } from '@/f1/driverMatch';
import { flagForCountry } from '@/f1/countryFlags';
import type { F1QualifyingResult, F1Race } from '@/f1/types';

const PAGE_SIZE = 12;

export function buildQualifyingUI(race: F1Race, results: F1QualifyingResult[], page = 0) {
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const slice = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const flag = flagForCountry(race.country);

  const lines = slice.map((r) => {
    const q = [r.Q1, r.Q2, r.Q3].filter(Boolean).join(' · ');
    return `**P${r.position}** ${driverDisplayName(r.driver)} — ${q || '—'}`;
  });

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`⏱️ **${flag} ${race.raceName} — Qualifying**`),
    new TextDisplayBuilder().setContent(lines.join('\n') || '> No qualifying data yet.'),
  );

  if (totalPages > 1) {
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`f1_quali:${race.season}:${race.round}:${page - 1}`)
          .setLabel('Prev')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page <= 0),
        new ButtonBuilder()
          .setCustomId(`f1_quali:${race.season}:${race.round}:${page + 1}`)
          .setLabel('Next')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page >= totalPages - 1),
      ),
    );
  }

  return container;
}

export function parseQualiButtonId(id: string) {
  if (!id.startsWith('f1_quali:')) return null;
  const [, season, round, page] = id.split(':');
  return { season, round, page: parseInt(page, 10) };
}
