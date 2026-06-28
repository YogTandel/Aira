import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildWarnDMUI(guild: any, moderator: any, reason?: string) {
  const icon = guild?.iconURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- **You have been warned in ${guild.name}**\n`,
            `> **Reason:** ${reason || 'No reason provided'}`,
            `> **Moderator:** ${moderator.username}`,
            ``,
            `-# Further violations may result in a timeout, kick, or ban`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
