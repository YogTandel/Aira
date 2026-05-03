import { icons } from '@/utils/icons';
import { getBotAvatar } from '@/utils/getBotProfile';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildCannotKickBotUI(bot: any, profile?: any) {
  const avatar = getBotAvatar(bot, profile);

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.warn} **Cannot Kick**`,
            ``,
            `> I cannot kick myself.`,
            ``,
            `-# That would be a bad idea`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}
