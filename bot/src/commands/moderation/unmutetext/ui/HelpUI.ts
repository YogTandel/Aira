import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnmuteTextHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Unmute Text Command**`,
            ``,
            `> Remove the text mute from a member, allowing them to send messages again.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/unmutetext user:@user\``,
            `> Unmute a user.`,
            ``,
            `> \`/unmutetext user:@user reason:appealed\``,
            `> Unmute a user with a reason.`,
            ``,
            `> \`/unmutetext help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`unmutetext @user\``,
            `> \`unmutetext @user appealed\``,
            ``,
            `**Notes:**`,
            ``,
            `> The bot must have \`Manage Roles\` permission and the \`Text Mute\` role must be below the bot's highest role.`,
            `> You must have \`Manage Roles\` permission or be an Administrator.`,
            ``,
            `-# Requires \`Manage Roles\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
