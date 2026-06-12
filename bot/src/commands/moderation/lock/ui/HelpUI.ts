import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildLockHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Lock Command**`,
            ``,
            `> Lock a channel.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/lock\``,
            `> Lock current channel.`,
            ``,
            `> \`/lock help:true\``,
            `> Show this help menu.`,
            ``,
            `> \`/lock #channel:#channel\``,
            `> Lock a specific channel.`,
            ``,
            `> \`/lock time:30m\``,
            `> Lock for a duration (1m, 1h, 1d, 1w, 1mo, 1y).`,
            ``,
            `-# Requires \`Manage Channels\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
