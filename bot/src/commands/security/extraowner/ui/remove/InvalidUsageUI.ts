import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildExtraOwnerRemoveInvalidUsageUI(client: any, executor: any) {
  const icon = executor?.displayAvatarURL?.({ size: 512 }) || client.user.displayAvatarURL();

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} Invalid Usage**`,
            ``,
            `> Please provide a valid user.`,
            `> Example: \`extraowner remove @user\``,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
