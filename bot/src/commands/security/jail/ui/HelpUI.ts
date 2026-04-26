import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { getBotAvatar } from '@/utils/getBotProfile';

export function buildJailHelpUI(client: any, user: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return (
    new ContainerBuilder()
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `**- Jail System Commands**\n\n> Quarantine system to isolate users from the server`,
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * MAIN COMMANDS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- Main Commands:**`,
            `> \`jail <user> [reason]\` - Jail a user (quarantine them)`,
            `> \`unjail <user>\` - Remove a user from jail`,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * SETUP & MANAGEMENT
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- Setup & Management:**`,
            `> \`jail setup\` - Set up the jail system`,
            `> \`jail enable\` - Enable the jail system`,
            `> \`jail disable\` - Disable the jail system`,
            `> \`jail reset\` - Reset jail system (delete role, channel, and data)`,
            `> \`jail list\` - List all jailed users`,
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
        new TextDisplayBuilder().setContent(
          [
            `**- Aliases:**`,
            `> \`quarantine\`, \`q\` - Aliases for jail`,
            `> \`unquarantine\`, \`uq\` - Aliases for unjail`,
            ``,
            `> -# Use \`help jail\` for detailed information about each command.`,
          ].join('\n'),
        ),
      )
  );
}
