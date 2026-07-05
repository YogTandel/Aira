import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildPredictionOpenUI(raceName: string, season: string, round: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `${icons.F1} **Predictions are open for ${raceName} (Round ${round})**`,
        ``,
        `Use \`/f1 prediction submit\` to enter your picks.`,
        ``,
        `**Format:**`,
        `P1:`,
        `P2:`,
        `P3:`,
        `Super hit:`,
        `Super flop:`,
        `Wild prediction:`,
        ``,
        `-# Picks are hidden until an admin closes predictions.`,
      ].join('\n'),
    ),
  );
}
