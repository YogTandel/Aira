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

export function buildAutomodPunishmentUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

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
                `**- ${icons.shield} Automod Punishment**`,
                ``,
                `> Configure what happens when automod is triggered.`,
                ``,
                `> Current: **None**`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
      )

      /**
       * SEPARATOR
       */
      .addSeparatorComponents()

      /**
       * OPTIONS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [`**Available Punishments:**`, ``, `- Warn`, `- Timeout`, `- Kick`, `- Ban`].join('\n'),
        ),
      )

      /**
       * BUTTONS
       */
      .addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('automod_punish_warn')
            .setLabel('Warn')
            .setStyle(ButtonStyle.Secondary),

          new ButtonBuilder()
            .setCustomId('automod_punish_timeout')
            .setLabel('Timeout')
            .setStyle(ButtonStyle.Primary),

          new ButtonBuilder()
            .setCustomId('automod_punish_kick')
            .setLabel('Kick')
            .setStyle(ButtonStyle.Danger),

          new ButtonBuilder()
            .setCustomId('automod_punish_ban')
            .setLabel('Ban')
            .setStyle(ButtonStyle.Danger),
        ),
      )
  );
}
