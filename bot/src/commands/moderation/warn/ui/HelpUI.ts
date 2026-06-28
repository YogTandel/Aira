import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildWarnHelpUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- **Warn Command**`,
            ``,
            `> **Usage:** \`>warn <user> [reason]\``,
            `> **Example:** \`>warn @User Breaking rules\``,
            ``,
            `> You can warn members by mention, username, or user ID.`,
            ``,
            `-# The user will receive a DM with the warning details`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
