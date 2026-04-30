import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsSetUI(client: any, guild: any, channelId: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `**- ${icons.tick} Logs Channel Set**`,
        ``,
        `> Automod logs will now be sent to <#${channelId}>.`,
      ].join('\n'),
    ),
  );
}
