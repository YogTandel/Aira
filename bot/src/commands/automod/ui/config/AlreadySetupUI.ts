import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodConfigAlreadySetupUI(client: any, guild: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder().addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.warn} Already Configured**`,
          ``,
          `> Automod is already configured for this server.`,
          `> You can reconfigure using \`automod config\`.`,
        ].join('\n'),
      ),
    ),
  );
}
