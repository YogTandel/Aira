import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildPrisonReleaseUI(client: any, guild: any, target: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.unlock} **Prison Sentence Expired**`,
    '',
    `> **User:** ${target}`,
    `> **Status:** Released`,
    '',
    '-# This user has been released from the prison and their roles restored.',
  ];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
