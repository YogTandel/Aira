import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildExtraOwnerResetCancelUI(client: any, guild: any, executor: any) {
  const icon =
    guild?.iconURL?.({ size: 1024 }) ||
    executor?.displayAvatarURL?.({ size: 512 }) ||
    client.user.displayAvatarURL();

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Reset Cancelled**`,
            ``,
            `> The reset action has been cancelled.`,
            `> No changes were made.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
