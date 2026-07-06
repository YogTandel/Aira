import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import type { listGuildPanels } from '@/ticket/db/ticketDb';
import { icons } from '@/utils/icons';

type PanelRow = Awaited<ReturnType<typeof listGuildPanels>>[number];

function panelLabel(panel: PanelRow, index: number) {
  const type = panel.panelType === 'button' ? 'Button' : 'Select';
  const title = panel.title?.trim() || `Panel ${index + 1}`;
  return `${title} (${type})`;
}

export function buildDeletePanelSelectUI(
  panels: PanelRow[],
  avatar: string,
  userId: string,
) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Delete Ticket Panel**'),
          new TextDisplayBuilder().setContent(
            `> Select a panel to remove from this server.\n> You will be asked to confirm before deletion.`,
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`ticket:select_delete_panel:${userId}`)
          .setPlaceholder('Select a panel to delete...')
          .addOptions(
            panels.map((panel, i) => ({
              label: panelLabel(panel, i).slice(0, 100),
              value: panel.id,
              description:
                `${panel.panelType === 'button' ? 'Button' : 'Select'} panel`.slice(0, 100),
            })),
          ),
      ),
    );
}

export function buildDeletePanelConfirmUI(
  panel: PanelRow,
  avatar: string,
  userId: string,
) {
  const type = panel.panelType === 'button' ? 'Button' : 'Select';
  const title = panel.title?.trim() || 'Untitled panel';
  const channel = panel.channelId ? `<#${panel.channelId}>` : 'Unknown channel';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`- ${icons.warn} **Confirm Panel Deletion**`),
          new TextDisplayBuilder().setContent(
            [
              `> **Panel:** ${title}`,
              `> **Type:** ${type}`,
              `> **Channel:** ${channel}`,
              ``,
              `> This will delete the panel message and remove it from the database.`,
              `> Open tickets from this panel will **not** be closed.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`ticket:delete_panel_confirm:${userId}:${panel.id}`)
          .setLabel('Delete Panel')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId(`ticket:delete_panel_cancel:${userId}`)
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}
