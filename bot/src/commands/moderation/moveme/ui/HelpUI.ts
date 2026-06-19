import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMoveMeHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Move Me Command**`,
            ``,
            `> Move yourself to another voice channel.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/moveme channel:#voice-channel\``,
            `> Move yourself to a specific voice channel.`,
            ``,
            `> \`/moveme target_user:@user\``,
            `> Move yourself to the voice channel of another user.`,
            ``,
            `> \`/moveme help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`moveme #voice-channel\``,
            `> \`moveme @target-user\``,
            ``,
            `**Notes:**`,
            ``,
            `> You must be connected to a voice channel.`,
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
