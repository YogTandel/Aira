import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodConfigCancelledUI(client: any, guild: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`**- ${icons.warn} Setup Cancelled**`, ``, `> Automod setup process was cancelled.`].join(
          '\n',
        ),
      ),
    ),
  );
}
