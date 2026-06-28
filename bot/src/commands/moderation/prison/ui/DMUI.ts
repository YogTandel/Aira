import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildPrisonDMUI(
  guild: any,
  moderator: any,
  reason?: string | null,
  time?: number | null,
) {
  const icon = guild?.iconURL?.({ size: 1024 });

  const lines: string[] = [
    `- **You have been imprisoned in ${guild.name}**`,
    '',
    `> **Moderator:** ${moderator.username}`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  if (time) {
    lines.push(`> **Duration:** ${time} seconds`);
  }

  lines.push('', '-# You can only chat in the prison channel.');
  lines.push('-# Contact a moderator if you believe this is a mistake.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
