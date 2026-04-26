import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

export function buildJailResetUI(client: any, user: any) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- Jail System Reset**`,
              ``,
              `> **This action will permanently:**`,
              ``,
              `> Delete the jail role`,
              `> Delete the jail channel`,
              `> Completely reset the jail system`,
              ``,
              `> **This action cannot be undone!**`,
              ``,
              `> -# Are you sure you want to proceed?`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 }))),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('jail_reset_confirm')
          .setLabel('Yes, Reset Everything')
          .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
          .setCustomId('jail_reset_cancel')
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Success),
      ),
    );
}
