import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildTempRoleSuccessUI(
  targetUser: any,
  role: any,
  moderator: any,
  durationLabel: string,
) {
  const icon =
    targetUser?.displayAvatarURL?.({ size: 1024 }) ||
    targetUser?.user?.displayAvatarURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Temporary Role Assigned**`,
            ``,
            `> **User:** <@${targetUser.id}>`,
            `> **Role:** ${role}`,
            `> **Duration:** ${durationLabel}`,
            `> **By:** <@${moderator.id}>`,
            ``,
            `-# The role will be automatically removed after the duration ends`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
