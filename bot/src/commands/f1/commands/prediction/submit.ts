import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  TextDisplayBuilder,
} from 'discord.js';

import { getOpenRound } from '@/commands/f1/db/f1PredictionDb';
import { buildF1ErrorUI } from '@/commands/f1/ui/ErrorUI';

export function predictButtonId(guildId: string, season: string, round: string) {
  return `f1_predict_btn:${guildId}:${season}:${round}`;
}

export function parsePredictButtonId(id: string) {
  if (!id.startsWith('f1_predict_btn:')) return null;
  const [, guildId, season, round] = id.split(':');
  return { guildId, season, round };
}

export function buildPredictionModal(guildId: string, season: string, round: string) {
  const modal = new ModalBuilder()
    .setCustomId(`f1_predict_submit:${guildId}:${season}:${round}`)
    .setTitle('F1 Prediction');

  const podiumFields = [
    { id: 'p1', label: 'P1', placeholder: 'e.g. Verstappen or VER' },
    { id: 'p2', label: 'P2', placeholder: 'e.g. Norris' },
    { id: 'p3', label: 'P3', placeholder: 'e.g. Russell' },
    { id: 'super_hit', label: 'Super hit', placeholder: 'Podium outside your top 3' },
  ];

  for (const field of podiumFields) {
    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId(field.id)
          .setLabel(field.label)
          .setPlaceholder(field.placeholder)
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(80),
      ),
    );
  }

  modal.addComponents(
    new ActionRowBuilder<TextInputBuilder>().addComponents(
      new TextInputBuilder()
        .setCustomId('bonus_picks')
        .setLabel('Super flop & Wild')
        .setPlaceholder('Super flop: Stroll\nWild: Alonso')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true)
        .setMaxLength(200),
    ),
  );

  return modal;
}

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildF1ErrorUI('This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const round = await getOpenRound(interaction.guild.id);
  if (!round) {
    return interaction.reply({
      components: [buildF1ErrorUI('Predictions are not open right now.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  return interaction.showModal(
    buildPredictionModal(round.guildId, round.season, round.round),
  );
}

export async function executePrefix(message: any) {
  if (!message.guild) {
    return message.reply({
      components: [buildF1ErrorUI('This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const round = await getOpenRound(message.guild.id);
  if (!round) {
    return message.reply({
      components: [buildF1ErrorUI('Predictions are not open right now.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return message.reply({
    components: [
      new ContainerBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`**Submit your picks for ${round.raceName}**`),
        )
        .addActionRowComponents(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setCustomId(predictButtonId(round.guildId, round.season, round.round))
              .setLabel('Open prediction form')
              .setStyle(ButtonStyle.Primary),
          ),
        ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
