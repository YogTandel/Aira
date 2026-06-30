import { icons } from '@/utils/icons';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';
import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildWhitelistResetUI(user: any, totalUsers = 0) {
  const categories = PROTECTIONS.map((p) => p.label);

  const formattedCategories = [];
  for (let i = 0; i < categories.length; i += 2) {
    formattedCategories.push(
      `• ${categories[i]}${categories[i + 1] ? `   • ${categories[i + 1]}` : ''}`,
    );
  }

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Whitelist Reset**`),
          new TextDisplayBuilder().setContent(
            `${icons.tick} **Reset Completed Successfully**\n\nAll whitelist data has been cleared across all protection categories.`,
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
          '- **Summary:**',
          `- Removed Users/Roles: **${totalUsers}**`,
          `- Categories Cleared: **${PROTECTIONS.length}**`,
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        `- **Affected Categories:**\n${formattedCategories.join('\n')}`,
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
