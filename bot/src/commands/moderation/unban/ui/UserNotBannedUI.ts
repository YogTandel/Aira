import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUserNotBannedUI(client: any, guild: any, target: any) {
  const icon =
    target?.displayAvatarURL?.({ size: 1024 }) ||
    guild?.iconURL?.({ size: 1024 }) ||
    client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.cross} **Unban Failed**`,
            ``,
            `> This user is not banned.`,
            ``,
            `-# Nothing to unban`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
