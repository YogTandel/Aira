import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailSetupCancelledUI(client: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [`**- ${icons.tick} Setup Cancelled**`, ``, `> Jail system setup was cancelled.`].join(
            '\n',
          ),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 }))),
  );
}
