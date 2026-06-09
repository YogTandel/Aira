import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUserClearSuccessUI(
  client: any,
  guild: any,
  targetUser: any,
  deletedCount: number,
) {
  const icon =
    targetUser?.displayAvatarURL?.({ size: 1024 }) ||
    targetUser?.user?.displayAvatarURL?.({ size: 1024 }) ||
    guild?.iconURL?.({ size: 1024 }) ||
    client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **User Messages Cleared**`,
            ``,
            `> **User:** <@${targetUser.id}> (\`${targetUser.id}\`)`,
            `> **Deleted:** ${deletedCount} messages`,
            ``,
            '-# Messages older than 14 days cannot be bulk deleted.',
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
