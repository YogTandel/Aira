import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

/** Components V2 warning when the 3s message-command cooldown is active. */
export function buildCommandCooldownUI(
  client: { user: { username: string; displayAvatarURL: (o: { size: number }) => string } },
  timeLeft: number,
) {
  const seconds = Math.max(0.1, timeLeft).toFixed(1);

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} Slow down**`,
            ``,
            `> Wait **${seconds}s** before running another command.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
