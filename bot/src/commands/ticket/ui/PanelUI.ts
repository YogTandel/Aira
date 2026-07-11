import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';

import type { TicketItemDraft, TicketPanelType } from '@/ticket/types';

const PANEL_EMBED_COLOR = 0x5865f2;

export type PublicPanelPayload = {
  embeds: EmbedBuilder[];
  components: ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>[];
};

/**
 * Classic embed + components panel (dropdown/buttons outside the embed),
 * matching Ascend / ClipWave-style ticket panels.
 */
export function buildPublicPanelMessage(
  panelType: TicketPanelType,
  items: TicketItemDraft[],
  title = 'Support Tickets',
  description = 'Click below to open a ticket with our team.',
  imageUrl?: string,
  footerText?: string,
): PublicPanelPayload {
  const embed = new EmbedBuilder()
    .setColor(PANEL_EMBED_COLOR)
    .setTitle(title.slice(0, 256))
    .setDescription(description.slice(0, 4096));

  const image = imageUrl?.trim();
  if (image) {
    embed.setImage(image);
  }

  if (footerText?.trim()) {
    embed.setFooter({ text: footerText.trim().slice(0, 2048) });
  }

  const components: ActionRowBuilder<ButtonBuilder | StringSelectMenuBuilder>[] = [];

  if (panelType === 'button') {
    const row = new ActionRowBuilder<ButtonBuilder>();
    for (const item of items.slice(0, 5)) {
      const btn = new ButtonBuilder()
        .setCustomId(`ticket:open:${item.categoryName}`)
        .setLabel(item.label.slice(0, 80))
        .setStyle(ButtonStyle.Secondary);
      if (item.emoji) {
        try {
          btn.setEmoji(item.emoji);
        } catch {
          // ignore invalid emoji
        }
      }
      row.addComponents(btn);
    }
    if (row.components.length) components.push(row);
  } else {
    const menu = new StringSelectMenuBuilder()
      .setCustomId('ticket:open_select')
      .setPlaceholder('Select a category…')
      .setMinValues(1)
      .setMaxValues(1)
      .addOptions(
        items.slice(0, 25).map((item) => {
          const opt: {
            label: string;
            value: string;
            description?: string;
            emoji?: string;
          } = {
            label: item.label.slice(0, 100),
            value: item.categoryName.slice(0, 100),
          };
          if (item.description?.trim()) {
            opt.description = item.description.slice(0, 100);
          }
          if (item.emoji) {
            opt.emoji = item.emoji;
          }
          return opt;
        }),
      );
    components.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu));
  }

  return { embeds: [embed], components };
}

/** Map DB panel item rows into draft shape used by the panel builder. */
export function mapPanelItemsToDrafts(
  items: {
    label: string;
    emoji?: string | null;
    description?: string | null;
    categoryName: string;
    customMessage?: string | null;
    imageUrl?: string | null;
  }[],
): TicketItemDraft[] {
  return items.map((item) => ({
    label: item.label,
    emoji: item.emoji ?? undefined,
    description: item.description ?? undefined,
    categoryName: item.categoryName,
    customMessage: item.customMessage ?? undefined,
    imageUrl: item.imageUrl ?? undefined,
  }));
}
