import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMoveHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Move Command**`,
            ``,
            `> Move a member to another voice channel.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/move user:@user channel:#voice-channel\``,
            `> Move a user to a specific voice channel.`,
            ``,
            `> \`/move user:@user target_user:@user\``,
            `> Move a user to the voice channel of another user.`,
            ``,
            `> \`/move help:true\``,
            `> Show this help menu.`,
            ``,
            `**Examples:**`,
            ``,
            `> \`/move user:@Aryan channel:General VC\``,
            `> Moves Aryan to General VC.`,
            ``,
            `> \`/move user:@Aryan target_user:@John\``,
            `> Moves Aryan to the voice channel where John is connected.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`move @user #voice-channel\``,
            `> \`move @user @target-user\``,
            ``,
            `**Notes:**`,
            ``,
            `> The target member must be connected to a voice channel.`,
            `> The bot must have permission to move members.`,
            `> You must have the \`Move Members\` permission.`,
            ``,
            `-# Requires \`Move Members\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
