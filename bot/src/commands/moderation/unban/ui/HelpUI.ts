import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnbanHelpUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- **Unban Command**`,
            ``,
            `> **Usage:** \`>unban <user> [reason]\``,
            `> **Example:** \`>unban @User Spamming\``,
            ``,
            `> You can unban members by mention, username, or user ID.`,
            ``,
            `-# Unbanned members can rejoin the server if they have an invite link`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
