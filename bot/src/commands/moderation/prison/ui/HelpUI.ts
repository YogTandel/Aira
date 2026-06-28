import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildPrisonHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.lock} **Prison Command**`,
            ``,
            `> Restrict a member to the prison channel for a specified duration.`,
            `> The member will lose all roles and be confined to the prison channel.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/prison user:@user time:10m\``,
            `> Prison a user for 10 minutes.`,
            ``,
            `> \`/prison user:@user time:1h reason:spam\``,
            `> Prison a user with a reason and duration.`,
            ``,
            `> \`/prison help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`prison @user 10m\``,
            `> \`prison @user 1h spamming\``,
            ``,
            `**Notes:**`,
            ``,
            `> If the \`Prison\` role or \`prison\` channel does not exist, the bot will create them.`,
            `> The member's current roles will be removed and restored upon release.`,
            `> The bot must have \`Manage Roles\` and \`Manage Channels\` permissions.`,
            `> You must have \`Manage Roles\` permission or be an Administrator.`,
            ``,
            `-# Requires \`Manage Roles\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
