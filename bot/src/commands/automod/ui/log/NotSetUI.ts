import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsNotSetUI(client: any, guild: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.warn} No Logs Channel**`, ``, `> Logs channel is not configured.`].join('\n'),
    ),
  );
}
