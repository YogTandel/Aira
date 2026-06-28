import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildVCKickHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.voice} **VC Kick Command**`,
            ``,
            `> **Usage:** \`vckick <user> [reason]\``,
            `> **Example:** \`vckick @User AFK\``,
            ``,
            `> Disconnects a user from their current voice channel.`,
            `> They can still rejoin unless they are muted or moved.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
