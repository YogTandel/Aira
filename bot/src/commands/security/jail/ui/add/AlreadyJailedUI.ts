import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildAlreadyJailedUI(client: any, guild: any, target: any) {
  const icon = guild?.iconURL?.({ size: 512 }) || client.user.displayAvatarURL({ size: 512 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} Already Jailed**`,
            ``,
            `> ${target} is already in jail.`,
            `> No action was taken.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
