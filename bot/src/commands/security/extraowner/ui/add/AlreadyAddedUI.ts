import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export function buildExtraOwnerAlreadyAddedUI(
  client: any,
  guild: any,
  target: string,
  executor: any,
) {
  const icon =
    guild?.iconURL?.({ size: 1024 }) ||
    executor?.displayAvatarURL?.({ size: 512 }) ||
    client.user.displayAvatarURL();

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.warn} Already Extra Owner**`,
            ``,
            `> ${target} is already an extra owner.`,
            `> No action was taken.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
