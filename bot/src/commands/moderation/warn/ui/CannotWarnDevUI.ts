import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildCannotWarnDevUI(targetUser: any) {
  const icon =
    targetUser?.displayAvatarURL?.({ size: 1024 }) ||
    targetUser?.user?.displayAvatarURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.warn} **Cannot Warn**`,
            ``,
            `> You cannot warn the developer of the bot.`,
            ``,
            `-# Nice try`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
