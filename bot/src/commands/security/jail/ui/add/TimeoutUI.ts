import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailTimeoutUI(client: any, target: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} Jail Timed Out**`,
            ``,
            `> Jail confirmation for ${target} timed out.`,
            `> Please run the command again.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
