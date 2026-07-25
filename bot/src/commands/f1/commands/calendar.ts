import { MessageFlags } from 'discord.js';

import { fetchSeasonCalendar, currentSeasonYear } from '@/f1/jolpicaClient';
import { buildCalendarUI } from '@/commands/f1/ui/CalendarUI';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';

function parseYear(input?: number | null) {
  const year = input ?? currentSeasonYear();
  if (!Number.isFinite(year) || year < 1950 || year > currentSeasonYear()) {
    return null;
  }
  return year;
}

export async function execute(interaction: any) {
  const year = parseYear(interaction.options.getInteger('year'));
  if (!year) {
    return interaction.reply({
      components: [buildF1ErrorUI(`Year must be between 1950 and ${currentSeasonYear()}.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const races = await fetchSeasonCalendar(year);
    if (!races.length) {
      return interaction.editReply({
        components: [buildF1ErrorUI(`No calendar data for ${year}.`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return interaction.editReply({
      components: [buildCalendarUI(year, races)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to fetch calendar from Jolpica API.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any, args: string[]) {
  const parsed = parseYear(args[0] ? parseInt(args[0], 10) : null);
  if (!parsed) {
    return message.reply({
      components: [
        buildF1ErrorUI(`Year must be between 1950 and ${currentSeasonYear()}.`),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  try {
    const races = await fetchSeasonCalendar(parsed);
    return message.reply({
      components: [buildCalendarUI(parsed, races)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch calendar from Jolpica API.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
