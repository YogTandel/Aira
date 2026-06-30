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

export function buildAntinukeStatusUI(user: any, enabled: boolean) {
  const statusText = enabled ? `${icons.tick} Enabled` : `${icons.nothing} Disabled`;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Antinuke System**`),
          new TextDisplayBuilder().setContent('> Protect your server from nukes and raids'),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`- **Status:** ${statusText}`),
      new TextDisplayBuilder().setContent(
        [
          '- **Available Commands:**',
          '`antinuke setup` - Interactive setup with advanced configuration',
          '`antinuke logs [#channel]` - Setup logging channel',
          '`antinuke help` - Show help information',
          '`antinuke reset` - Reset all antinuke data (with confirmation)',
          '`whitelist <user/role>` - Manage whitelist settings',
          '`comeing soon...` - View action counts with interactive menu',
          '`extraowner` - Manage extra owners (server owner only)',
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
