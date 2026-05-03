import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildCannotSelfKickUserUI(user: any) {
  const icon =
    user?.displayAvatarURL?.({ size: 1024 }) || user?.user?.displayAvatarURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.warn} **Cannot Kick Yourself**`,
            ``,
            `> You cannot kick yourself.`,
            ``,
            `-# That would be awkward`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
