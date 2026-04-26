import { icons } from '@/utils/icons';
import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

export function buildJailConfirmUI(client: any, target: any, reason: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.tick} Confirm Jail Action**`,
              `> **User:** ${target}`,
              `> **Reason:** ${reason || 'No reason provided'}`,
              ``,
              `**- What will happen:**`,
              `> Roles will be removed`,
              `> Quarantine role will be applied`,
              `> User restricted to jail channel`,
              ``,
              `> -# This action cannot be undone automatically!`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(target.displayAvatarURL({ size: 512 })),
        ),
    )

    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('confirm_jail')
          .setLabel('Jail')
          .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
          .setCustomId('cancel_jail')
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Success),
      ),
    );
}
