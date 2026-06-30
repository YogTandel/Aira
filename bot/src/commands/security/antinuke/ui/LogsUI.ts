import { icons } from '@/utils/icons';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildLogsSuccessUI(user: any, channel: any) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Antinuke Logs Configured**`),
          new TextDisplayBuilder().setContent(`${icons.tick} Log system successfully configured.`),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `- **${icons.logs} Log Channel:** ${channel}`,
          `- **Status:** ${icons.tick} Active`,
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **What will be logged?**',
          '- Punishments (ban/kick/timeout)',
          '- Failed punishments',
          '- Hierarchy warnings',
          '- Suspicious activity alerts',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        `> Make sure the bot has permission to send messages in this channel.`,
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Configured by <@${user.id}>`),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel('View Channel')
          .setStyle(ButtonStyle.Link)
          .setURL(`https://discord.com/channels/${channel.guild.id}/${channel.id}`),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
