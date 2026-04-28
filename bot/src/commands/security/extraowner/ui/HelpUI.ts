import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildExtraOwnerHelpUI(client: any, user: any) {
  return (
    new ContainerBuilder()
      /**
       * HEADER
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `**- ${icons.crown} Extra Owner Management**`,
                `> Manage additional users who can control the system.`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(
            new ThumbnailBuilder().setURL(
              user?.displayAvatarURL?.({ size: 512 }) || client.user.displayAvatarURL(),
            ),
          ),
      )

      /**
       * SEPARATOR
       */
      .addSeparatorComponents()

      /**
       * USAGE
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- Usage**`,
            `> \`extraowner add <user>\` - Add a user as extra owner`,
            `> \`extraowner remove <user>\` - Remove extra owner`,
            `> \`extraowner list\` - List all extra owners`,
            `> \`extraowner reset\` - Remove all extra owners`,
          ].join('\n'),
        ),
      )

      /**
       * SEPARATOR
       */
      .addSeparatorComponents()

      /**
       * ALIASES
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent([`**- Aliases**`, `> \`eo\` - Short alias`].join('\n')),
      )

      /**
       * SEPARATOR
       */
      .addSeparatorComponents()

      /**
       * INFO
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- Information**`,
            `> Extra owners can manage the system like the server owner.`,
            `> They can control security features and configurations.`,
            `> Only the server owner can add/remove extra owners.`,
          ].join('\n'),
        ),
      )
  );
}
