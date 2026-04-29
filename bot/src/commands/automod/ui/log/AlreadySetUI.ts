import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsAlreadySetUI(client: any, guild: any, channelId: string) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`**- ${icons.warn} Already Set**`, ``, `> Logs are already set to <#${channelId}>.`].join(
          '\n',
        ),
      ),
    ),
  );
}
