import { icons } from '@/utils/icons';
import { getBotAvatar } from '@/utils/getBotProfile';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildCannotTimeoutBotUI(bot: any, profile?: any) {
  const avatar = getBotAvatar(bot, profile);

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.warn} **Cannot Timeout**`,
            ``,
            `> I cannot timeout myself.`,
            ``,
            `-# That would be a bad idea`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}
