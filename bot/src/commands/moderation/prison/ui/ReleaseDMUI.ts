import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildPrisonReleaseDMUI(guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 });

  const lines: string[] = [
    `- **You have been released from prison in ${guild.name}**`,
    '',
    '> Your roles have been restored.',
    '> You can now access all channels as before.',
    '',
    '-# If you believe this was a mistake, contact a moderator.',
  ];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
