import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import type { TicketItemDraft, TicketPanelType } from '@/ticket/types';

export function buildPublicPanelMessage(
  panelType: TicketPanelType,
  items: TicketItemDraft[],
  title = 'Support Tickets',
  description = 'Click below to open a ticket with our team.',
  imageUrl?: string,
) {
  const container = new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`${icons.ticket} **${title}**`),
      new TextDisplayBuilder().setContent(description),
    );

  const image = imageUrl?.trim();
  if (image) {
    container
      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems({
          media: { url: image },
        }),
      );
  }

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
  );

  if (panelType === 'button') {
    const row = new ActionRowBuilder<ButtonBuilder>();
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const btn = new ButtonBuilder()
        .setCustomId(`ticket:open:${item.categoryName}`)
        .setLabel(item.label)
        .setStyle(ButtonStyle.Secondary);
      if (item.emoji) btn.setEmoji(item.emoji);
      row.addComponents(btn);
    }
    container.addActionRowComponents(row);
  } else {
    container.addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('ticket:open_select')
          .setPlaceholder('Select a ticket category')
          .addOptions(
            items.map((item) => ({
              label: item.label.slice(0, 100),
              value: item.categoryName.slice(0, 100),
              description: item.description?.slice(0, 100),
              emoji: item.emoji ? { name: item.emoji } : undefined,
            })),
          ),
      ),
    );
  }

  return container;
}
