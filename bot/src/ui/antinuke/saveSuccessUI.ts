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

export function buildSaveSuccessEmbed(user: any, data: any) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Settings Saved Successfully**`),
          new TextDisplayBuilder().setContent(`${icons.tick} All antinuke settings are now active.`),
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
          '- **Configuration Summary:**',
          `**Active Protections:** ${data.protections}/13`,
          '**System Status:** Enabled',
          `**Extra Owners:** ${data.owners}`,
          `**Total Whitelisted:** ${data.whitelist}`,
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **Next Steps:**',
          '• Your server is now protected',
          '• Use `whitelist` to manage access',
          '• Use `antinuke setup` anytime to edit',
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Configured by <@${user.id}>`),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}
