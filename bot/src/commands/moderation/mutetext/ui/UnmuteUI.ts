import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMuteTextUnmuteUI(client: any, guild: any, target: any, role: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.tick} **Text Mute Expired**`,
    '',
    `> **User:** ${target}`,
    `> **Role:** ${role.name}`,
    `> **Status:** Unmuted`,
    '',
    '-# This user can now send messages in text channels again.',
  ];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
