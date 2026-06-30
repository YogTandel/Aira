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

export function buildAntinukeToggleUI(user: any, enabled: boolean) {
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
          '`antinuke setup` - Interactive setup',
          '`antinuke logs [#channel]` - Setup logs',
          '`antinuke help` - Help menu',
          '`antinuke reset` - Reset config',
          '`whitelist <user/role>` - Manage whitelist',
          '`extraowner` - Manage owners',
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
