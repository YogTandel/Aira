import { MessageFlags } from 'discord.js';

import { fetchNextRace } from '@/f1/jolpicaClient';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildNextRaceUI } from '@/commands/f1/ui/NextRaceUI';

export async function execute(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const race = await fetchNextRace();
    if (!race) {
      return interaction.editReply({
        components: [buildF1ErrorUI('No upcoming race found.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return interaction.editReply({
      components: [buildNextRaceUI(race)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to fetch next race.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any) {
  try {
    const race = await fetchNextRace();
    if (!race) {
      return message.reply({
        components: [buildF1ErrorUI('No upcoming race found.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return message.reply({
      components: [buildNextRaceUI(race)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch next race.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
