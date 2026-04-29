import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildWhitelistRemoveSuccessUI(client: any, guild: any, target: string) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`**- ${icons.tick} Removed from Whitelist**`, ``, `> ${target} has been removed.`].join(
          '\n',
        ),
      ),
    ),
  );
}
