import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailDisableSuccessUI(client: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Jail System Disabled**`,
            ``,
            `> Jail system has been disabled successfully.`,
            ``,
            `- **Status:** System Inactive`,
            `- **Jail Role:** Preserved`,
            `- **Jail Channel:** Preserved`,
            ``,
            `> -# Users cannot be jailed until the system is enabled again.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
