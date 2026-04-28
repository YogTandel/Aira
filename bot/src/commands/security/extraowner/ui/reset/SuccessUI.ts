import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildExtraOwnerResetSuccessUI(client: any, guild: any, executor: any) {
  const icon =
    guild?.iconURL?.({ size: 1024 }) ||
    executor?.displayAvatarURL?.({ size: 512 }) ||
    client.user.displayAvatarURL();

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Extra Owners Reset**`,
            ``,
            `> All extra owners have been successfully removed.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
