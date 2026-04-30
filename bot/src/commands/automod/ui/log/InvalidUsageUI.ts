import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsInvalidUsageUI(client: any, user: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.cross} Invalid Usage**`, ``, `> Please provide a valid channel.`].join('\n'),
    ),
  );
}
