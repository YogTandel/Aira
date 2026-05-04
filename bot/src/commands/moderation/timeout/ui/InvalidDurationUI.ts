import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildInvalidDurationUI(client: any) {
  const icon = client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.warn} **Invalid Duration**`,
            ``,
            `> Invalid time unit. Use \`s\`, \`m\`, \`h\`, \`d\`, \`w\`, \`mo\`, or \`y\`.`,
            ``,
            `-# Example: \`30m\`, \`2h\`, \`1d\``,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
