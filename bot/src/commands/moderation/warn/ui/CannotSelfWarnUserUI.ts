import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildCannotSelfWarnUserUI(user: any) {
  const icon =
    user?.displayAvatarURL?.({ size: 1024 }) || user?.user?.displayAvatarURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.warn} **Cannot Warn Yourself**`,
            ``,
            `> You cannot warn yourself.`,
            ``,
            `-# That would be awkward`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
