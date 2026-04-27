import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailSetupAlreadyUI(client: any, roleId?: string, channelId?: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- Jail System Already Setup**`,
              ``,
              `> Jail system is already configured in this server.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
        ),
    )

    .addSeparatorComponents()

    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- Current Configuration:**`,
          roleId ? `> **Role:** <@&${roleId}>` : `> **Role:** Not found`,
          channelId ? `> **Channel:** <#${channelId}>` : `> **Channel:** Not found`,
          ``,
          `> -# Use \`jail reset\` to reconfigure.`,
        ].join('\n'),
      ),
    );
}
