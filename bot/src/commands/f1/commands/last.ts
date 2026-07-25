import { MessageFlags } from 'discord.js';

import { fetchLastRaceResults } from '@/f1/jolpicaClient';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildLastResultsUI } from '@/commands/f1/ui/LastResultsUI';

export async function execute(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const data = await fetchLastRaceResults();
    if (!data) {
      return interaction.editReply({
        components: [buildF1ErrorUI('No recent race results found.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return interaction.editReply({
      components: [buildLastResultsUI(data.race, data.results)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to fetch last race results.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any) {
  try {
    const data = await fetchLastRaceResults();
    if (!data) {
      return message.reply({
        components: [buildF1ErrorUI('No recent race results found.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return message.reply({
      components: [buildLastResultsUI(data.race, data.results)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch last race results.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
