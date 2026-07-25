import { MessageFlags } from 'discord.js';

import { currentSeasonYear, fetchQualifying } from '@/f1/jolpicaClient';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildGridUI } from '@/commands/f1/ui/GridUI';

export async function execute(interaction: any) {
  const round = interaction.options.getInteger('round');
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const data = await fetchQualifying(
      currentSeasonYear(),
      round ?? 'last',
    );
    if (!data?.results.length) {
      return interaction.editReply({
        components: [buildF1ErrorUI('Starting grid not available yet.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return interaction.editReply({
      components: [buildGridUI(data.race, data.results)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to fetch starting grid.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any, args: string[]) {
  const round = args[0] ? parseInt(args[0], 10) : undefined;

  try {
    const data = await fetchQualifying(currentSeasonYear(), round ?? 'last');
    if (!data?.results.length) {
      return message.reply({
        components: [buildF1ErrorUI('Starting grid not available yet.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return message.reply({
      components: [buildGridUI(data.race, data.results)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch starting grid.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
