import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export function buildJailLogUI(
  client: any,
  type: 'jail' | 'unjail',
  target: string,
  moderator: string,
  reason?: string,
) {
  const isJail = type === 'jail';

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${isJail ? icons.lock : icons.unlock} ${
              isJail ? 'User Jailed' : 'User Released'
            }**`,
            ``,
            `> **User:** ${target}`,
            `> **Moderator:** ${moderator}`,
            ...(isJail ? [`> **Reason:** ${reason || 'No reason'}`] : []),
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
