import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodLogsRemovedUI(client: any, guild: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`**- ${icons.tick} Logs Removed**`, ``, `> Automod logs have been disabled.`].join('\n'),
      ),
    ),
  );
}
