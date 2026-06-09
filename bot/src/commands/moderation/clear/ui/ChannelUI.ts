import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildChannelSuccessUI(
  client: any,
  guild: any,
  channel: any,
  deletedCount: number,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Channel Cleared**`,
            ``,
            `> **Channel:** <#${channel.id}>`,
            `> **Deleted:** ${deletedCount} messages`,
            ``,
            '-# Messages older than 14 days cannot be bulk deleted.',
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
