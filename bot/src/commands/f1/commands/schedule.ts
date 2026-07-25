import { MessageFlags } from 'discord.js';

import { resolveCurrentGp } from '@/f1/currentGp';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildScheduleUI } from '@/commands/f1/ui/ScheduleUI';

export async function execute(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const info = await resolveCurrentGp();
    if (!info) {
      return interaction.editReply({
        components: [buildF1ErrorUI('Could not load the current Grand Prix weekend.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return interaction.editReply({
      components: [buildScheduleUI(info)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to fetch schedule from Jolpica API.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any) {
  try {
    const info = await resolveCurrentGp();
    if (!info) {
      return message.reply({
        components: [buildF1ErrorUI('Could not load the current Grand Prix weekend.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return message.reply({
      components: [buildScheduleUI(info)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch schedule from Jolpica API.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
