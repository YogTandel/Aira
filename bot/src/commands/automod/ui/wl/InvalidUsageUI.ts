import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildWhitelistInvalidUsageUI(client: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`**- ${icons.cross} Invalid Usage**`, ``, `> Please provide a valid user or role.`].join(
          '\n',
        ),
      ),
    ),
  );
}
