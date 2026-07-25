import { MessageFlags } from 'discord.js';

import { findSoonestSession } from '@/f1/currentGp';
import { resolveCurrentGp } from '@/f1/currentGp';
import { buildCountdownUI } from '@/commands/f1/ui/CountdownUI';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';

export async function execute(interaction: any) {
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const info = await resolveCurrentGp();
    if (!info) {
      return interaction.editReply({
        components: [buildF1ErrorUI('No Grand Prix weekend found.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const session = findSoonestSession(info.race);
    if (!session) {
      return interaction.editReply({
        components: [buildF1ErrorUI('No session times available.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return interaction.editReply({
      components: [buildCountdownUI(info.race, session)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to fetch countdown.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function executePrefix(message: any) {
  try {
    const info = await resolveCurrentGp();
    if (!info) {
      return message.reply({
        components: [buildF1ErrorUI('No Grand Prix weekend found.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const session = findSoonestSession(info.race);
    if (!session) {
      return message.reply({
        components: [buildF1ErrorUI('No session times available.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    return message.reply({
      components: [buildCountdownUI(info.race, session)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return message.reply({
      components: [buildF1ErrorUI('Failed to fetch countdown.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
