import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildNickDMUI(
  guild: any,
  moderator: any,
  nickname: string,
  reason?: string | null,
) {
  const icon = guild?.iconURL?.({ size: 1024 });

  const lines: string[] = [
    `- **Your nickname in ${guild.name} has been changed**`,
    '',
    `> **New Nickname:** \`${nickname}\``,
    `> **Moderator:** ${moderator.username}`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  lines.push('', '-# Contact a moderator if you believe this is a mistake.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
