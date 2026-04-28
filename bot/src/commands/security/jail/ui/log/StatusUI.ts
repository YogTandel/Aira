import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailLogStatusUI(client: any, channelId?: string | null) {
  const enabled = !!channelId;

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- Jail Logs Status**`,
            ``,
            `> **Status:** ${enabled ? 'Enabled' : 'Disabled'}`,
            `> **Channel:** ${enabled ? `<#${channelId}>` : 'Not configured'}`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
