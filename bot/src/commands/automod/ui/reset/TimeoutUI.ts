import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildAutomodResetTimeoutUI(client: any, user: any) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `**- ${icons.warn} Reset Timeout**`,
        ``,
        `> The reset dialog has timed out after 3 minutes of inactivity.`,
        ``,
        `> Use \`/automod reset\` to try again.`,
      ].join('\n'),
    ),
  );
}
