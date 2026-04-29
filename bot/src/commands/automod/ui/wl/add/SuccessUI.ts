import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildWhitelistAddSuccessUI(
  client: any,
  guild: any,
  target: string,
  type: 'user' | 'role',
) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.tick} Added to Whitelist**`,
          ``,
          `> ${target} has been added as a **${type} whitelist**.`,
        ].join('\n'),
      ),
    ),
  );
}
