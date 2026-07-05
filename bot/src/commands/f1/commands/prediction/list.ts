import { MessageFlags } from 'discord.js';

import { getActiveRound, listPredictions } from '@/commands/f1/db/f1PredictionDb';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildPredictionListUI } from '@/commands/f1/ui/PredictionMineUI';

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildF1ErrorUI('This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const round = await getActiveRound(interaction.guild.id);
  if (!round) {
    return interaction.reply({
      components: [buildF1ErrorUI('No active prediction round found.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const rows = await listPredictions(interaction.guild.id, round.season, round.round);
  const hidden = round.status === 'open';

  return interaction.reply({
    components: [buildPredictionListUI(round.raceName, rows, hidden)],
    flags: MessageFlags.IsComponentsV2,
  });
}
