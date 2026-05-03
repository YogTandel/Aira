import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildBanDMUI(guild: any, moderator: any, reason?: string) {
  const icon = guild?.iconURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- **You have been banned from ${guild.name}**\n`,
            `> **Reason:** ${reason || 'No reason provided'}`,
            `> **Moderator:** ${moderator.username}`,
            ``,
            `-# Contact the server owner, admin or mod if you believe this is a mistake`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
