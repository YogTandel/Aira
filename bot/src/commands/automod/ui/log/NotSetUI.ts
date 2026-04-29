import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsNotSetUI(client: any, guild: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`**- ${icons.warn} No Logs Channel**`, ``, `> Logs channel is not configured.`].join('\n'),
      ),
    ),
  );
}
