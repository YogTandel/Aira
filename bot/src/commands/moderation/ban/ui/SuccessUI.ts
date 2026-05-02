import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildBanSuccessUI(targetUser: any, moderator: any, reason?: string) {
  const icon =
    targetUser?.displayAvatarURL?.({ size: 1024 }) ||
    targetUser?.user?.displayAvatarURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Member Banned**`,
            ``,
            `> **User:** <@${targetUser.id}> (\`${targetUser.id}\`)`,
            `> **Reason:** ${reason || 'No reason provided'}`,
            `> **By:** <@${moderator.id}>`,
            ``,
            `-# Use \`/unban\` to reverse this action`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
