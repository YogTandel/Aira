import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

export function buildHideSuccessUI(
  client: any,
  guild: any,
  channel: any,
  user: any,
  isDisabled: boolean = false,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return (
    new ContainerBuilder()

      /**
       * SECTION (TEXT + THUMBNAIL)
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `**- Successfully Hidden**`,
                `> **Channel:** <#${channel.id}>`,
                `> **Hidden for:** @everyone`,
                `> **Hidden By:** <@${user.id}>`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
      )

      /**
       * BUTTON ROW (SEPARATE)
       */
      .addActionRowComponents(
        new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`hide_toggle:${channel.id}`)
            .setLabel('Unhide')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(isDisabled),

          new ButtonBuilder()
            .setCustomId('delete_message')
            .setLabel('Delete')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(isDisabled),
        ),
      )
  );
}
