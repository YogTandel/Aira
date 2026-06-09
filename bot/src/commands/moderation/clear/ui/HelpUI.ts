import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildClearHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Clear Command**`,
            ``,
            `> Manage and delete messages in your server.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/clear\``,
            `> Clear all messages in the current channel.`,
            ``,
            `> \`/clear help:true\``,
            `> Show this help menu.`,
            ``,
            `> \`/clear chat:#channel\``,
            `> Clear all messages in a specific channel.`,
            ``,
            `> \`/clear user:@user\``,
            `> Delete messages from a specific user.`,
            `> Scans the last 100 messages.`,
            ``,
            `> \`/clear messages:50\``,
            `> Delete a specific number of messages.`,
            `> Max: 1000 messages.`,
            ``,
            `-# Requires \`Manage Messages\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
