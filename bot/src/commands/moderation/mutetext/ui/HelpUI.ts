import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMuteTextHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Text Mute Command**`,
            ``,
            `> Prevent a member from sending messages in text channels.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/mutetext user:@user\``,
            `> Mute a user permanently.`,
            ``,
            `> \`/mutetext user:@user time:30m\``,
            `> Mute a user for a duration (1m, 1h, 1d, 1w, 1mo, 1y).`,
            ``,
            `> \`/mutetext user:@user time:30m reason:spam\``,
            `> Mute a user with a reason and duration.`,
            ``,
            `> \`/mutetext help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`mutetext @user\``,
            `> \`mutetext @user 30m\``,
            `> \`mutetext @user 10m spamming\``,
            ``,
            `**Notes:**`,
            ``,
            `> If the \`Text Mute\` role does not exist, the bot will create it.`,
            `> The role will be set up to deny \`Send Messages\` in all text channels.`,
            `> The bot must have \`Manage Roles\` permission and the role must be below the bot's highest role.`,
            `> You must have \`Manage Roles\` permission or be an Administrator.`,
            ``,
            `-# Requires \`Manage Roles\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
