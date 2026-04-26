import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildJailResetCancelledUI(client: any, user: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [`**- ${icons.tick} Reset Cancelled**`, ``, `> Jail system reset was cancelled.`].join(
            '\n',
          ),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 }))),
  );
}
