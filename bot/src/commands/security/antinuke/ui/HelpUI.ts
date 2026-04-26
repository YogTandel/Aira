import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';
import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildAntinukeHelpUI(client: any, user: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return (
    new ContainerBuilder()
      /**
       * Header
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`${icons.shield} **Antinuke Help**`),
            new TextDisplayBuilder().setContent(
              `> Protect your server from nukes and raids with Aira Antinuke`,
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       *  COMMANDS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Commands:**`),
        new TextDisplayBuilder().setContent(
          [
            '`antinuke` → Show antinuke overview',
            '`antinuke setup` → Interactive setup with advanced configuration',
            '`antinuke enable` → Enable antinuke',
            '`antinuke disable` → Disable antinuke',
            '`antinuke logs [#channel]` → Setup logging channel',
            '`antinuke help` → Show this help message',
            '`antinuke reset` → Reset all antinuke data (with confirmation)',
            '`antinuke scan` → Scan vulnerabilities',
            '`antinuke punishment` → Configure punishments',
            '`antinuke toggle` → Toggle antinuke features',
            '`antinuke status` → Show current antinuke status',
            '`whitelist <user/role>` → Manage whitelist settings',
            '`extraowner` → Manage extra owners (server owner only)',
            '`comeing soon...` → More features coming soon!',
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       *  PROTECTIONS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Protection Categories:**`),

        new TextDisplayBuilder().setContent(
          [
            '`ban` → Mass ban protection',
            '`unban` → Mass unban protection',
            '`kick` → Mass kick protection',
            '`bot_add` → Bot add protection',
            '`channel` → Channel protection',
            '`role` → Role protection',
            '`webhook` → Webhook protection',
            '`emoji_sticker` → Emoji/sticker protection',
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       *  INFO
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **What is Antinuke?**`),

        new TextDisplayBuilder().setContent(
          [
            'Antinuke protects your server from malicious actions:',
            '- Mass banning members',
            '- Mass deleting channels',
            '- Mass deleting roles',
            '- Unauthorized bots',
            '- Malicious webhooks',
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       *  FOOTER
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
      )
  );
}
