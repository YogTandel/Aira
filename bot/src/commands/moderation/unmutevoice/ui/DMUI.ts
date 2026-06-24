import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnmuteVoiceDMUI(
  guild: any,
  moderator: any,
  reason?: string | null,
) {
  const icon = guild?.iconURL?.({ size: 1024 });

  const lines: string[] = [
    `- **Your voice mute has been lifted in ${guild.name}**`,
    '',
    `> **Moderator:** ${moderator.username}`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  lines.push('', '-# You can now join and speak in voice channels again.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
