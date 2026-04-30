import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsRemovedUI(client: any, guild: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.tick} Logs Removed**`, ``, `> Automod logs have been disabled.`].join('\n'),
    ),
  );
}
