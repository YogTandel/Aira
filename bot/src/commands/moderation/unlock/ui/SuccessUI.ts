import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnlockSuccessUI(client: any, guild: any, channel: any, duration?: number) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.tick} **Channel Unlocked**`,
    '',
    `> **Channel:** <#${channel.id}>`,
  ];

  if (duration) {
    lines.push(`> **Duration:** ${duration} seconds`);
    lines.push(`> **Status:** Temporary Unlock`);
  } else {
    lines.push(`> **Status:** Permanent Unlock`);
  }

  lines.push('', '-# Members can now send messages in this channel.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
