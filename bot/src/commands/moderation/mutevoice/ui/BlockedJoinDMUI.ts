import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMuteVoiceBlockedJoinDMUI(guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 });

  const lines: string[] = [
    `- **You are not allowed to join any voice channels in ${guild.name}**`,
    '',
    `> You have been voice muted and cannot connect to any voice channel in this server.`,
    '',
    '-# If you believe this is a mistake, contact a moderator.',
  ];

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
