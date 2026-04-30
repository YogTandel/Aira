import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodConfigTimeoutUI(client: any, user: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `**- ${icons.warn} Setup Timed Out**`,
        ``,
        `> You took too long.`,
        `> Run command again.`,
      ].join('\n'),
    ),
  );
}
