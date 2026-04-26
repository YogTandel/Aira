import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildCooldownUI(client: any, timeLeft: number) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} Cooldown Active**`,
            ``,
            `> Please wait **${timeLeft.toFixed(2)}s** before using this command again.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
