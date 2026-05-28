import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildUntimeoutSuccessUI(target: any, moderator: any, reason?: string) {
  const avatar = target.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Member Timeout Removed**`,
            ``,
            `> **User:** <@${target.id}>`,
            `> **By:** <@${moderator.id}>`,
            ...(reason ? [`> **Reason:** ${reason}`] : []),
            ``,
            `-# Member can now send messages`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}
