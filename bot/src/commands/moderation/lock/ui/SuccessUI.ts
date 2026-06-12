import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildLockSuccessUI(client: any, guild: any, channel: any, duration?: number) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.tick} **Channel Locked**`,
    '',
    `> **Channel:** <#${channel.id}>`,
  ];

  if (duration) {
    lines.push(`> **Duration:** ${duration} seconds`);
    lines.push(`> **Status:** Temporary Lock`);
  } else {
    lines.push(`> **Status:** Permanent Lock`);
  }

  lines.push('', '-# Members can no longer send messages in this channel.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
