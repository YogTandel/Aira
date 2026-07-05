import { MessageFlags } from 'discord.js';

import { closeRound, getOpenRound } from '@/commands/f1/db/f1PredictionDb';
import { canManageF1Predictions } from '@/commands/f1/utils/admin';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildSimpleUI } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply({
      components: [buildF1ErrorUI('This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (!canManageF1Predictions(interaction.member)) {
    return interaction.reply({
      components: [buildF1ErrorUI('You need Manage Server permission to close predictions.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const round = await getOpenRound(interaction.guild.id);
  if (!round) {
    return interaction.reply({
      components: [buildF1ErrorUI('No open prediction round found.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await closeRound(round.guildId, round.season, round.round);

  return interaction.reply({
    components: [
      buildSimpleUI(
        `${icons.tick} **Predictions closed for ${round.raceName} (R${round.round}).**\n> Submissions are locked. Picks are now visible.`,
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
