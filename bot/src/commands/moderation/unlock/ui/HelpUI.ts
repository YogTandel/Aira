import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnlockHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Unlock Command**`,
            ``,
            `> Unlock a channel.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/unlock\``,
            `> Unlock current channel.`,
            ``,
            `> \`/unlock help:true\``,
            `> Show this help menu.`,
            ``,
            `> \`/unlock #channel:#channel\``,
            `> Unlock a specific channel.`,
            ``,
            `> \`/unlock time:<time>\``,
            `> Unlock for a duration (1m, 1h, 1d, 1w, 1mo, 1y). Auto-relocks after time.`,
            ``,
            `-# Requires \`Manage Channels\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
