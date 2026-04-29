import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildAutomodLogsMainUI(client: any, guild: any, channelId?: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.logs} Automod Logs**`,
            ``,
            `> Configure where automod actions are logged.`,
            ``,
            `> Current: ${channelId ? `<#${channelId}>` : '**Not Set**'}`,
            ``,
            `**Commands:**`,
            `- \`automod logs set <channel>\``,
            `- \`automod logs remove\``,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
