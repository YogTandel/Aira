import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export function buildJailSuccessUI(client: any, target: any, reason: string, moderator: any) {
  const avatar =
    typeof target === 'string'
      ? client.user.displayAvatarURL()
      : target.displayAvatarURL({ size: 512 });

  const userMention = typeof target === 'string' ? target : `<@${target.id}>`;

  const modMention = typeof moderator === 'string' ? moderator : `<@${moderator.id}>`;

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} User Jailed Successfully**`,
            ``,
            `> **User:** ${userMention}`,
            `> **Moderator:** ${modMention}`,
            `> **Reason:** ${reason}`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}
