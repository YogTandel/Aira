import { MessageFlags } from 'discord.js';

import { fetchNextRace } from '@/f1/jolpicaClient';
import { getOpenRound, openRound } from '@/commands/f1/db/f1PredictionDb';
import { canManageF1Predictions } from '@/commands/f1/utils/admin';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildPredictionOpenUI } from '@/commands/f1/ui/PredictionOpenUI';

export async function execute(interaction: any) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply({
      components: [buildF1ErrorUI('This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (!canManageF1Predictions(interaction.member)) {
    return interaction.reply({
      components: [buildF1ErrorUI('You need Manage Server permission to open predictions.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const existing = await getOpenRound(interaction.guild.id);
  if (existing) {
    return interaction.reply({
      components: [
        buildF1ErrorUI(
          `Predictions are already open for **${existing.raceName}** (R${existing.round}).`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const race = await fetchNextRace();
    if (!race) {
      return interaction.editReply({
        components: [buildF1ErrorUI('No upcoming race found to open predictions for.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    await openRound({
      guildId: interaction.guild.id,
      season: race.season,
      round: race.round,
      raceName: race.raceName,
      openedBy: interaction.user.id,
    });

    const ui = buildPredictionOpenUI(race.raceName, race.season, race.round);
    await interaction.channel?.send({
      components: [ui],
      flags: MessageFlags.IsComponentsV2,
    });

    const { buildSimpleUI } = await import('@/ui/SimpleUI');
    const { icons } = await import('@/utils/icons');

    return interaction.editReply({
      components: [
        buildSimpleUI(
          `${icons.tick} **Predictions opened for ${race.raceName}** (Round ${race.round}).`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to open predictions.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
