import { MessageFlags } from 'discord.js';

import { currentSeasonYear, fetchSprint } from '@/f1/jolpicaClient';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildSprintUI } from '@/commands/f1/ui/SprintUI';

export async function execute(interaction: any) {
  const round = interaction.options.getInteger('round');
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const data = await fetchSprint(currentSeasonYear(), round ?? 'last');
    if (!data?.results.length) {
      return interaction.editReply({
        components: [
          buildF1ErrorUI('Sprint results not available (non-sprint weekend or not finished).'),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return interaction.editReply({
      components: [buildSprintUI(data.race, data.results)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to fetch sprint results.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any, args: string[]) {
  const round = args[0] ? parseInt(args[0], 10) : undefined;

  try {
    const data = await fetchSprint(currentSeasonYear(), round ?? 'last');
    if (!data?.results.length) {
      return message.reply({
        components: [
          buildF1ErrorUI('Sprint results not available (non-sprint weekend or not finished).'),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return message.reply({
      components: [buildSprintUI(data.race, data.results)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch sprint results.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
