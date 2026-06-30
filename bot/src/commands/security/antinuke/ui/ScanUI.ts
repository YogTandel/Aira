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

export function buildAntinukeScanUI(user: any, data: {
  dangerous: string[];
  adminList: string;
  botList: string;
}) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Security Scan Results**`),
          new TextDisplayBuilder().setContent(
            '> Below are the security issues found in your server:',
          ),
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
        `- **Dangerous and should be fixed:**\n${
          data.dangerous.length ? data.dangerous.join('\n') : `No issues found ${icons.tick}`
        }`,
      ),
      new TextDisplayBuilder().setContent(
        `- **Roles with administrator permission:**\n${data.adminList}`,
      ),
      new TextDisplayBuilder().setContent(
        `- **Bot roles with dangerous permissions:**\n${data.botList}`,
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **Recommendations:**',
          '• Remove administrator permissions',
          '• Review bot permissions',
          '• Setup verification role',
          '• Enable Antinuke',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        `- **${icons.locked} Antinuke Status:** Enabled | Use \`antinuke enable\``,
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('antinuke_fix')
          .setLabel('Fix Issues')
          .setStyle(ButtonStyle.Primary),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
