import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildAutomodConfigCancelledUI(client: any, user: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.warn} Setup Cancelled**`, ``, `> Automod setup has been cancelled.`].join('\n'),
    ),
  );
}
