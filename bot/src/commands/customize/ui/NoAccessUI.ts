import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildNoAccessUI(client: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} Access Denied**`,
            ``,
            `> You do not have permission to use this command.`,
            ``,
            `**- Required Access:**`,
            `> - Server Owner`,
            `> - Administrator`,
            `> - Extra Owner`,
            `> - Bot Developer`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 }))),
  );
}
