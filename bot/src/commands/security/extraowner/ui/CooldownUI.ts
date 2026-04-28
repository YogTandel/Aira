import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildExtraOwnerCooldownUI(client: any, user: any, seconds: number) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.warn} Slow Down**`,
            ``,
            `> ${user}, you are using commands too fast.`,
            `> Please wait **${seconds}s** before trying again.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(
          user?.displayAvatarURL?.({ size: 512 }) || client.user.displayAvatarURL(),
        ),
      ),
  );
}
