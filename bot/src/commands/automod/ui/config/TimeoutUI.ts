import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodConfigTimeoutUI(client: any, guild: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.warn} Setup Timed Out**`,
          ``,
          `> You took too long to respond.`,
          `> Please run the command again.`,
        ].join('\n'),
      ),
    ),
  );
}
