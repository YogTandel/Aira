import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildBanHelpUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- **Ban Command**`,
            ``,
            `> **Usage:** \`>ban <user> [reason]\``,
            `> **Example:** \`>ban @User Spamming\``,
            ``,
            `> You can ban members by mention, username, or user ID.`,
            ``,
            `-# Banned members cannot rejoin unless unbanned`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
