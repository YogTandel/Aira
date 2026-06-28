import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildNoWarnPermissionUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.cross} **Access Denied**`,
            ``,
            `> You need \`Moderate Members\` permission or Administrator to use this command.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
