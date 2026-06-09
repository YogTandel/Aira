import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildClearSuccessUI(
  client: any,
  guild: any,
  deletedCount: number,
  targetUser?: any,
  channel?: any,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.tick} **Messages Cleared**`,
    ``,
    `> **Deleted:** ${deletedCount} messages`,
  ];

  if (targetUser) {
    lines.push(`> **User:** <@${targetUser.id}>`);
  }

  if (channel) {
    lines.push(`> **Channel:** <#${channel.id}>`);
  }

  lines.push('', '-# Messages older than 14 days cannot be bulk deleted.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(lines.join('\n')),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
