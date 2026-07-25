import { MessageFlags } from 'discord.js';

import {
  currentSeasonYear,
  fetchConstructorStandings,
  fetchDriverStandings,
} from '@/f1/jolpicaClient';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import {
  buildConstructorStandingsUI,
  buildDriverStandingsUI,
} from '@/commands/f1/ui/StandingsUI';

function validateYear(championship: string, year: number) {
  const min = championship === 'constructor' ? 1958 : 1950;
  const max = currentSeasonYear();
  return year >= min && year <= max ? year : null;
}

export async function execute(interaction: any, page = 0) {
  const championship = interaction.options.getString('championship', true);
  const yearInput = interaction.options.getInteger('year');
  const year = validateYear(championship, yearInput ?? currentSeasonYear());

  if (!year) {
    const min = championship === 'constructor' ? 1958 : 1950;
    return interaction.reply({
      components: [
        buildF1ErrorUI(
          `Year must be between ${min} and ${currentSeasonYear()} for ${championship} standings.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (page === 0) await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    if (championship === 'driver') {
      const { meta, standings } = await fetchDriverStandings(year);
      const ui = buildDriverStandingsUI(year, standings, meta.round, page);
      if (page === 0) {
        return interaction.editReply({ components: [ui], flags: MessageFlags.IsComponentsV2 });
      }
      return ui;
    }

    const { meta, standings } = await fetchConstructorStandings(year);
    const ui = buildConstructorStandingsUI(year, standings, meta.round, page);
    if (page === 0) {
      return interaction.editReply({ components: [ui], flags: MessageFlags.IsComponentsV2 });
    }
    return ui;
  } catch {
    if (page === 0) {
      return interaction.editReply({
        components: [buildF1ErrorUI('Failed to fetch standings.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }
    return buildF1ErrorUI('Failed to fetch standings.');
  }
}

export async function executePrefix(message: any, args: string[]) {
  const championship = (args[0] ?? 'driver').toLowerCase();
  if (championship !== 'driver' && championship !== 'constructor') {
    return message.reply({
      components: [buildF1ErrorUI('Use `driver` or `constructor`.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const year = validateYear(championship, args[1] ? parseInt(args[1], 10) : currentSeasonYear());
  if (!year) {
    const min = championship === 'constructor' ? 1958 : 1950;
    return message.reply({
      components: [
        buildF1ErrorUI(
          `Year must be between ${min} and ${currentSeasonYear()} for ${championship} standings.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  try {
    if (championship === 'driver') {
      const { meta, standings } = await fetchDriverStandings(year);
      return message.reply({
        components: [buildDriverStandingsUI(year, standings, meta.round)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const { meta, standings } = await fetchConstructorStandings(year);
    return message.reply({
      components: [buildConstructorStandingsUI(year, standings, meta.round)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch standings.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
