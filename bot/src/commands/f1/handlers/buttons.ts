import { MessageFlags } from 'discord.js';

import {
  currentSeasonYear,
  fetchConstructorStandings,
  fetchDriverStandings,
  fetchQualifying,
} from '@/f1/jolpicaClient';
import {
  buildPredictionModal,
  parsePredictButtonId,
} from '@/commands/f1/commands/prediction/submit';
import { parseQualiButtonId, buildQualifyingUI } from '@/commands/f1/ui/QualifyingUI';
import { parseStandingsButtonId } from '@/commands/f1/ui/StandingsUI';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import {
  buildConstructorStandingsUI,
  buildDriverStandingsUI,
} from '@/commands/f1/ui/StandingsUI';

export async function handleF1Button(interaction: any) {
  const id = interaction.customId;

  const predictBtn = parsePredictButtonId(id);
  if (predictBtn) {
    if (!interaction.guild || predictBtn.guildId !== interaction.guild.id) {
      await interaction.reply({
        components: [buildF1ErrorUI('Invalid prediction button.')],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return true;
    }

    await interaction.showModal(
      buildPredictionModal(predictBtn.guildId, predictBtn.season, predictBtn.round),
    );
    return true;
  }

  if (id.startsWith('f1_standings:')) {
    const parsed = parseStandingsButtonId(id);
    if (!parsed) return false;

    await interaction.deferUpdate();

    try {
      if (parsed.championship === 'driver') {
        const { meta, standings } = await fetchDriverStandings(parsed.year);
        await interaction.editReply({
          components: [buildDriverStandingsUI(parsed.year, standings, meta.round, parsed.page)],
          flags: MessageFlags.IsComponentsV2,
        });
      } else {
        const { meta, standings } = await fetchConstructorStandings(parsed.year);
        await interaction.editReply({
          components: [
            buildConstructorStandingsUI(parsed.year, standings, meta.round, parsed.page),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }
    } catch {
      // ignore pagination failure
    }
    return true;
  }

  if (id.startsWith('f1_quali:')) {
    const parsed = parseQualiButtonId(id);
    if (!parsed || parsed.page < 0) return false;

    await interaction.deferUpdate();

    try {
      const data = await fetchQualifying(
        parseInt(parsed.season, 10) || currentSeasonYear(),
        parseInt(parsed.round, 10),
      );
      if (!data) return true;

      await interaction.editReply({
        components: [buildQualifyingUI(data.race, data.results, parsed.page)],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch {
      // ignore
    }
    return true;
  }

  return false;
}
