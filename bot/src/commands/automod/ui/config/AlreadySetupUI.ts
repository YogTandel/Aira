import { icons } from '@/utils/icons';
import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';

export function buildAutomodConfigAlreadySetupUI(client: any, guild: any, user: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `**- ${icons.warn} Already Configured**`,
        ``,
        `> Automod is already configured for this server.`,
        `> You can re-run setup anytime.`,
      ].join('\n'),
    ),
  );
}
