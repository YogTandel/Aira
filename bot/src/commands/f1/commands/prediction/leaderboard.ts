import { MessageFlags } from 'discord.js';

import { currentSeasonYear } from '@/f1/jolpicaClient';
import { getSeasonLeaderboard } from '@/commands/f1/db/f1PredictionDb';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildLeaderboardUI } from '@/commands/f1/ui/LeaderboardUI';

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildF1ErrorUI('This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const season = String(currentSeasonYear());
  const rows = await getSeasonLeaderboard(interaction.guild.id, season);

  return interaction.reply({
    components: [
      buildLeaderboardUI(
        season,
        rows.map((r) => ({
          userId: r.userId,
          totalPoints: r.totalPoints,
          racesScored: r.racesScored,
        })),
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
