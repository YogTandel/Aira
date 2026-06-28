import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildNukeHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Nuke Command**`,
            ``,
            `> Delete a channel and recreate it with the same settings, clearing all messages.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/nuke\``,
            `> Nuke the current channel (the channel the command is used in).`,
            ``,
            `> \`/nuke channel:#channel\``,
            `> Nuke a specific channel.`,
            ``,
            `> \`/nuke help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`nuke\` (nukes current channel)`,
            `> \`nuke #channel\` (nukes the mentioned channel)`,
            ``,
            `**Notes:**`,
            ``,
            `> A confirmation prompt will appear before nuking.`,
            `> The bot must have \`Manage Channels\` permission.`,
            `> You must have \`Manage Channels\` permission or be an Administrator.`,
            ``,
            '-# Requires `Manage Channels` permission',
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
