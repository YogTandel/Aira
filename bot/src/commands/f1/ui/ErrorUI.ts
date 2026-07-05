import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildF1ErrorUI(message: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`${icons.cross} **${message}**`),
  );
}
