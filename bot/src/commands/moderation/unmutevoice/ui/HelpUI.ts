import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnmuteVoiceHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Unmute Voice Command**`,
            ``,
            `> Remove the voice mute from a member, allowing them to join and speak in voice channels again.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/unmutevoice user:@user\``,
            `> Unmute a user.`,
            ``,
            `> \`/unmutevoice user:@user reason:appealed\``,
            `> Unmute a user with a reason.`,
            ``,
            `> \`/unmutevoice help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`unmutevoice @user\``,
            `> \`unmutevoice @user appealed\``,
            ``,
            `**Notes:**`,
            ``,
            `> The bot must have \`Manage Roles\` permission and the \`Voice Mute\` role must be below the bot's highest role.`,
            `> You must have \`Manage Roles\` permission or be an Administrator.`,
            ``,
            `-# Requires \`Manage Roles\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
