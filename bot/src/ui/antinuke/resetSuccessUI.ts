import { icons } from '@/utils/icons';
import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildResetSuccessEmbed(user: any, data: any) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.autoplay} **Settings Reset to Default**`),
          new TextDisplayBuilder().setContent(
            `${icons.tick} All antinuke settings have been restored to default values.`,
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
        [
          '- **Reset Summary:**',
          `**Protections Reset:** ${data.protections}/13`,
          '**Default Limit:** 3',
          '**Default Punishment:** Ban',
          '**System Status:** Enabled',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **What Changed:**',
          '• All limits restored to default',
          '• All punishments set to **Ban**',
          '• All protections re-enabled',
          '• Custom configurations cleared',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **Next Steps:**',
          '• Review settings if needed',
          '• Customize limits per category',
          '• Use `antinuke setup` to fine-tune',
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Reset by <@${user.id}>`),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}
