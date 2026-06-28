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

export function buildNukeConfirmUI(client: any, guild: any, channel: any, executor: any) {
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
              `${icons.warn} **Nuke Channel**`,
              ``,
              `> This will **delete** ${channel} and recreate it.`,
              `> All messages will be permanently lost.`,
              ``,
              `> This action **cannot be undone**.`,
              ``,
              `> Are you sure you want to continue?`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )

    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('nuke_confirm')
          .setLabel('Nuke')
          .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
          .setCustomId('nuke_cancel')
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}
