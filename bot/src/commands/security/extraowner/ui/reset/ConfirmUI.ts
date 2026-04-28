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

export function buildExtraOwnerResetConfirmUI(client: any, guild: any, executor: any) {
  const icon =
    guild?.iconURL?.({ size: 1024 }) ||
    executor?.displayAvatarURL?.({ size: 512 }) ||
    client.user.displayAvatarURL();

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.warn} Reset Extra Owners**`,
              ``,
              `> This will remove **ALL extra owners** from this server.`,
              `> This action **cannot be undone**.`,
              ``,
              `> Are you sure you want to continue?`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )

    .addSeparatorComponents()

    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('extraowner_reset_confirm')
          .setLabel('Confirm')
          .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
          .setCustomId('extraowner_reset_cancel')
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}
