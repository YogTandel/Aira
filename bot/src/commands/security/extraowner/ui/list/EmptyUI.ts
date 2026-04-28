import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildExtraOwnerListEmptyUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} No Extra Owners**`,
            ``,
            `> There are currently no extra owners configured.`,
            `> Use \`extraowner add @user\` to add one.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
