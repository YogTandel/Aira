import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildAutomodResetCancelledUI(client: any, user: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `**- ${icons.others} Reset Cancelled**`,
        ``,
        `> AutoMod reset has been cancelled.`,
      ].join('\n'),
    ),
  );
}
