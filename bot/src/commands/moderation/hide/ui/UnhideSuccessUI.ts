// ui/UnhideSuccessUI.ts
import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

export function buildUnhideSuccessUI(client: any, guild: any, channel: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- Successfully Visible**`,
              `> **Channel:** <#${channel.id}>`,
              `> **Visible for:** @everyone`,
              `> **Visible By:** <@${user.id}>`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`hide_toggle:${channel.id}`)
          .setLabel('Hide')
          .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
          .setCustomId('delete_message')
          .setLabel('Delete')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}
