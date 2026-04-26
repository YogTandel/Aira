import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailLogSuccessUI(client: any, channelId: string) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Jail Logs Configured**`,
            ``,
            `> Logs channel has been successfully set.`,
            ``,
            `- **Channel:** <#${channelId}>`,
            `- **Status:** Enabled`,
            ``,
            `> -# All jail actions will now be logged.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
