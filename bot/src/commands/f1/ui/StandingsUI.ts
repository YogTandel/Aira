import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { driverDisplayName } from '@/f1/driverMatch';
import { flagForCountry } from '@/f1/countryFlags';
import type { F1ConstructorStanding, F1DriverStanding } from '@/f1/types';

const PAGE_SIZE = 12;

export function standingsButtonId(championship: string, year: number, page: number) {
  return `f1_standings:${championship}:${year}:${page}`;
}

export function parseStandingsButtonId(id: string) {
  if (!id.startsWith('f1_standings:')) return null;
  const [, championship, year, page] = id.split(':');
  return {
    championship: championship as 'driver' | 'constructor',
    year: parseInt(year, 10),
    page: parseInt(page, 10),
  };
}

export function buildDriverStandingsUI(
  year: number,
  standings: F1DriverStanding[],
  round?: string,
  page = 0,
) {
  const totalPages = Math.max(1, Math.ceil(standings.length / PAGE_SIZE));
  const slice = standings.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const header = round
    ? `🏆 **${year} Driver Championship** (after R${round})`
    : `🏆 **${year} Driver Championship**`;

  const lines = slice.map((s) => {
    const flag = flagForCountry(s.driver.nationality);
    const wins = parseInt(s.wins, 10);
    const winText = wins > 0 ? ` (${wins} win${wins === 1 ? '' : 's'})` : '';
    return `${s.position}. ${flag} ${s.driver.givenName} ${s.driver.familyName} — **${s.points}** pts${winText}`;
  });

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(header),
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  if (totalPages > 1) {
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(standingsButtonId('driver', year, page - 1))
          .setLabel('Prev')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page <= 0),
        new ButtonBuilder()
          .setCustomId(standingsButtonId('driver', year, page + 1))
          .setLabel('Next')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page >= totalPages - 1),
      ),
    );
  }

  return container;
}

export function buildConstructorStandingsUI(
  year: number,
  standings: F1ConstructorStanding[],
  round?: string,
  page = 0,
) {
  const totalPages = Math.max(1, Math.ceil(standings.length / PAGE_SIZE));
  const slice = standings.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const header = round
    ? `🏆 **${year} Constructor Championship** (after R${round})`
    : `🏆 **${year} Constructor Championship**`;

  const lines = slice.map((s) => {
    const flag = flagForCountry(s.constructor.nationality);
    const wins = parseInt(s.wins, 10);
    const winText = wins > 0 ? ` (${wins})` : '';
    return `${s.position}. ${flag} ${s.constructor.name} — **${s.points}** pts${winText}`;
  });

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(header),
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  if (totalPages > 1) {
    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(standingsButtonId('constructor', year, page - 1))
          .setLabel('Prev')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page <= 0),
        new ButtonBuilder()
          .setCustomId(standingsButtonId('constructor', year, page + 1))
          .setLabel('Next')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(page >= totalPages - 1),
      ),
    );
  }

  return container;
}
