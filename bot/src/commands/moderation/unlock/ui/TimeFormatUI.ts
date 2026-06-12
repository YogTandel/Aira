import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnlockTimeFormatUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.cross} **Invalid Time Format**`,
            ``,
            `> Please use one of the following formats:`,
            ``,
            `> \`1m\`  - 1 minute`,
            `> \`1h\`  - 1 hour`,
            `> \`1d\`  - 1 day`,
            `> \`1w\`  - 1 week`,
            `> \`1mo\` - 1 month`,
            `> \`1y\`  - 1 year`,
            ``,
            `> **Example:** \`/unlock time:30m\` unlocks for 30 minutes`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
