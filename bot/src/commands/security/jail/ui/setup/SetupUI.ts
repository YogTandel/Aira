import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { getBotAvatar } from '@/utils/getBotProfile';

export function buildJailSetupUI(client: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return (
    new ContainerBuilder()
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `**- Jail System Setup**`,
                ``,
                `> The bot will perform the following actions:`,
                ``,
                `> **Steps:**`,
                `> - Create a **Quarantine** role`,
                `> - Create a **jail** channel`,
                `> - Configure permissions for all channels and categories`,
                `> - Set up the jail channel permissions`,
                ``,
                `> This process may take a few moments depending on server size.`,
                `> -# **IMPORTANT:** Make sure my role is at the top of the role hierarchy!`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
      )

      /**
       * BUTTONS
       */
      .addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('jail_setup_continue')
            .setLabel('Continue')
            .setStyle(ButtonStyle.Success),

          new ButtonBuilder()
            .setCustomId('jail_setup_cancel')
            .setLabel('Cancel')
            .setStyle(ButtonStyle.Danger),
        ),
      )
  );
}
