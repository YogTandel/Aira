import { MessageFlags } from 'discord.js';

import { fetchRaceResults } from '@/f1/jolpicaClient';
import { scorePrediction } from '@/f1/scoring';
import {
  bumpSeasonTotal,
  getActiveRound,
  listUnscoredPredictions,
  markRoundScored,
  savePredictionScore,
} from '@/commands/f1/db/f1PredictionDb';
import { canManageF1Predictions } from '@/commands/f1/utils/admin';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildPredictionResultsUI } from '@/commands/f1/ui/PredictionResultsUI';

export async function execute(interaction: any) {
  if (!interaction.guild || !interaction.member) {
    return interaction.reply({
      components: [buildF1ErrorUI('This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (!canManageF1Predictions(interaction.member)) {
    return interaction.reply({
      components: [buildF1ErrorUI('You need Manage Server permission to score predictions.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const round = await getActiveRound(interaction.guild.id);
  if (!round) {
    return interaction.reply({
      components: [buildF1ErrorUI('No prediction round to score.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (round.status === 'open') {
    return interaction.reply({
      components: [buildF1ErrorUI('Close predictions before scoring this round.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (round.status === 'scored') {
    return interaction.reply({
      components: [buildF1ErrorUI('This round has already been scored.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const seasonNum = parseInt(round.season, 10);
    const roundNum = parseInt(round.round, 10);
    const data = await fetchRaceResults(seasonNum, roundNum);

    if (!data?.results.length) {
      return interaction.editReply({
        components: [buildF1ErrorUI('Race results are not available yet.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const podium = data.results
      .filter((r) => ['1', '2', '3'].includes(String(r.positionText)))
      .map((r) => r.driver.driverId);

    const picks = await listUnscoredPredictions(
      interaction.guild.id,
      round.season,
      round.round,
    );

    for (const pick of picks) {
      const scored = scorePrediction(
        {
          p1: pick.p1DriverId ?? '',
          p2: pick.p2DriverId ?? '',
          p3: pick.p3DriverId ?? '',
          super_hit: pick.superHitDriverId ?? '',
          super_flop: pick.superFlopDriverId ?? '',
          wild: pick.wildDriverId ?? '',
        },
        data.results,
      );

      await savePredictionScore(
        pick.guildId,
        pick.season,
        pick.round,
        pick.userId,
        scored.points,
        scored.breakdown,
      );
      await bumpSeasonTotal(pick.guildId, pick.userId, pick.season, scored.points);
    }

    await markRoundScored(interaction.guild.id, round.season, round.round);

    const { listPredictions } = await import('@/commands/f1/db/f1PredictionDb');
    const allPicks = await listPredictions(interaction.guild.id, round.season, round.round);

    return interaction.editReply({
      components: [buildPredictionResultsUI(round.raceName, allPicks, podium)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch {
    return interaction.editReply({
      components: [buildF1ErrorUI('Failed to score predictions.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
