import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { getBotAvatar } from '@/utils/getBotProfile';

export function buildAutomodConfigSetupUI(client: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.others} Automod Setup**`,
              ``,
              `> This will configure protection systems automatically.`,
              ``,
              `> **Includes:**`,
              `> • Anti Spam`,
              `> • Mention Spam`,
              `> • Bad Words Filter`,
              `> • Anti Links`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('automod_setup_start')
          .setLabel('Start Setup')
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId('automod_setup_cancel')
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Danger),
      ),
    );
}
