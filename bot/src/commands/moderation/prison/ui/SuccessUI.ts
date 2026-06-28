import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildPrisonSuccessUI(
  client: any,
  guild: any,
  target: any,
  moderator: any,
  reason?: string | null,
  time?: number | null,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.lock} **Member Prisond**`,
    '',
    `> **User:** ${target}`,
    `> **Moderator:** ${moderator}`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  if (time) {
    lines.push(`> **Duration:** ${time} seconds`);
  }

  lines.push('', '-# This user has been restricted to the prison channel.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
