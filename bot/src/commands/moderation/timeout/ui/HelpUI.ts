import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildTimeoutHelpUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- **Timeout Command**`,
            ``,
            `> **Usage:** \`>timeout <user> [duration] [reason]\``,
            `> **Example:** \`>timeout @User 1h Spamming\``,
            ``,
            `> **Duration units:**`,
            `> \`s\` seconds · \`m\` minutes · \`h\` hours`,
            `> \`d\` days · \`w\` weeks · \`mo\` months`,
            ``,
            `-# Default duration is 30 minutes if not specified`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
