import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildAutomodAlreadyEnabledUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.warn} Automod Already Enabled**`,
            ``,
            `> The automod system is already active.`,
            `> No changes were made.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
