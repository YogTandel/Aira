import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildTimeoutDMUI(
  guild: any,
  moderator: any,
  duration: string,
  expiresAt: number,
  reason?: string,
) {
  const icon = guild?.iconURL?.({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- **You have been muted in ${guild.name}**`,
            ``,
            `> **Duration:** \`${duration}\``,
            `> **Expires:** <t:${expiresAt}:R>`,
            `> **Reason:** ${reason || 'No reason provided'}`,
            `> **Moderator:** ${moderator.username}`,
            ``,
            `-# Contact a moderator if you believe this is a mistake`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
