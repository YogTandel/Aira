import { MessageFlags } from 'discord.js';

import { matchDriverInput } from '@/f1/driverMatch';
import { getOpenRound, upsertPrediction } from '@/commands/f1/db/f1PredictionDb';
import { parseBonusPicks } from '@/commands/f1/utils/parseBonusPicks';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';
import { buildPredictionSubmitUI } from '@/commands/f1/ui/PredictionSubmitUI';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function handleF1PredictionModal(interaction: any) {
  const id = interaction.customId;
  if (!id.startsWith('f1_predict_submit:')) return false;
  if (!interaction.guild) return true;

  const [, guildId, season, round] = id.split(':');
  if (guildId !== interaction.guild.id) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This prediction form is for a different server.`, true),
    );
    return true;
  }

  const openRound = await getOpenRound(interaction.guild.id);
  if (!openRound || openRound.season !== season || openRound.round !== round) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Predictions are no longer open for this round.`, true),
    );
    return true;
  }

  const p1Raw = interaction.fields.getTextInputValue('p1');
  const p2Raw = interaction.fields.getTextInputValue('p2');
  const p3Raw = interaction.fields.getTextInputValue('p3');
  const superHitRaw = interaction.fields.getTextInputValue('super_hit');
  const bonusRaw = interaction.fields.getTextInputValue('bonus_picks');
  const { superFlop: superFlopRaw, wild: wildRaw } = parseBonusPicks(bonusRaw);

  const year = parseInt(season, 10) || 'current';
  const fields = [
    { key: 'P1', raw: p1Raw },
    { key: 'P2', raw: p2Raw },
    { key: 'P3', raw: p3Raw },
    { key: 'Super hit', raw: superHitRaw },
    { key: 'Super flop', raw: superFlopRaw },
    { key: 'Wild', raw: wildRaw },
  ];

  const matched: Record<string, Awaited<ReturnType<typeof matchDriverInput>>> = {};
  for (const field of fields) {
    if (!field.raw?.trim()) {
      await interaction.reply({
        components: [buildF1ErrorUI(`${field.key} is required.`)],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return true;
    }

    const driver = await matchDriverInput(field.raw, year);
    if (!driver) {
      await interaction.reply({
        components: [buildF1ErrorUI(`Unknown driver for ${field.key}: **${field.raw}**`)],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
      return true;
    }
    matched[field.key] = driver;
  }

  await upsertPrediction({
    guildId: interaction.guild.id,
    season,
    round,
    userId: interaction.user.id,
    p1: matched.P1!.display,
    p2: matched.P2!.display,
    p3: matched.P3!.display,
    superHit: matched['Super hit']!.display,
    superFlop: matched['Super flop']!.display,
    wild: matched.Wild!.display,
    p1DriverId: matched.P1!.driverId,
    p2DriverId: matched.P2!.driverId,
    p3DriverId: matched.P3!.driverId,
    superHitDriverId: matched['Super hit']!.driverId,
    superFlopDriverId: matched['Super flop']!.driverId,
    wildDriverId: matched.Wild!.driverId,
  });

  await interaction.reply({
    components: [buildPredictionSubmitUI(openRound.raceName)],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });

  return true;
}
