import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildWhitelistHelpUI(client: any, user: any) {
  return (
    new ContainerBuilder()

      /**
       * HEADER
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`${icons.shield} **Whitelist System**`),
            new TextDisplayBuilder().setContent(
              `> Manage trusted users and roles that bypass antinuke protections`,
            ),
          )
          .setThumbnailAccessory(
            new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
          ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * COMMANDS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Commands:**`),

        new TextDisplayBuilder().setContent(
          [
            '`whitelist add <user/role>` → Manage whitelist for a specific user or role',
            '`whitelisted [category]` → View all whitelisted users and roles',
            '`whitelist remove <user/role> [category]` → Remove a user or role from whitelist',
            '`whitelistreset [category]` →  Reset whitelist for a category or all categories',
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * ALIASES
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Aliases:**`),

        new TextDisplayBuilder().setContent(
          [
            '`wl` → whitelist',
            '`wld` → whitelisted',
            '`unwl` → unwhitelist',
            '`wlreset` → whitelistreset',
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * INFORMATION
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **How Whitelist Works:**`),

        new TextDisplayBuilder().setContent(
          [
            'Whitelisted users bypass antinuke protections.',
            '- Can perform actions without triggering punishments',
            '- Can be applied globally or per category',
            '- Useful for admins, bots, and trusted staff',
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * EXTRA INFO
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Tips:**`),

        new TextDisplayBuilder().setContent(
          [
            '- Avoid whitelisting too many users',
            '- Always verify trusted roles',
            '- Use category-based control for better security',
            '- Combine with limits for balanced protection',
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * FOOTER
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
      )
  );
}
