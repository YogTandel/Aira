import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsAlreadySetUI(client: any, guild: any, channelId: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`**- ${icons.warn} Already Set**`, ``, `> Logs are already set to <#${channelId}>.`].join(
        '\n',
      ),
    ),
  );
}
