import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildPredictionSubmitUI(raceName: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      `${icons.tick} **Prediction saved for ${raceName}.**\n> You can re-submit anytime before predictions close.`,
    ),
  );
}
