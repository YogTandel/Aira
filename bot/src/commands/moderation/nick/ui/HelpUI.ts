import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildNickHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Nickname Command**`,
            ``,
            `> Change a member's nickname in the server.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/nick user:@user nickname:NewName\``,
            `> Set a user's nickname. Both fields are required.`,
            ``,
            `> \`/nick user:@user nickname:NewName reason:inappropriate name\``,
            `> Set a user's nickname with a reason.`,
            ``,
            `> \`/nick help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`nick @user NewName\``,
            `> \`nick @user NewName inappropriate name\``,
            ``,
            `**Notes:**`,
            ``,
            `> The nickname will be applied immediately.`,
            `> The bot must have \`Manage Nicknames\` permission.`,
            `> The bot's highest role must be above the target member's highest role.`,
            `> You must have \`Manage Nicknames\` permission or be an Administrator.`,
            ``,
            '-# Requires `Manage Nicknames` permission',
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
