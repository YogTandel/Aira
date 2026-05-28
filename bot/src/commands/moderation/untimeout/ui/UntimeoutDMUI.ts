import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildUntimeoutDMUI(guild: any, moderator: any, reason?: string) {
  const icon = guild?.iconURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Your Timeout Has Been Removed**`,
            ``,
            `> **Server:** ${guild.name}`,
            `> **Removed By:** ${moderator.username}`,
            `> **Reason:** ${reason || 'No reason provided'}`,
            ``,
            `-# You can now send messages again`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
