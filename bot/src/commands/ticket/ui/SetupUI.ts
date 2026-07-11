import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  RoleSelectMenuBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { MAX_PANEL_ITEMS, MAX_TICKET_PANELS } from '@/ticket/types';
import type { TicketItemDraft, TicketSetupSession } from '@/ticket/types';
import {
  DEFAULT_PANEL_DESCRIPTION,
  DEFAULT_PANEL_TITLE,
  DEFAULT_SYSTEM_MESSAGE,
} from '@/ticket/types';

function thumb(avatar: string) {
  return new ThumbnailBuilder().setURL(avatar);
}

export function buildPanelManagementUI(panelCount: number, avatar: string) {
  const hasPanels = panelCount > 0;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Ticket Panel Management**'),
          new TextDisplayBuilder().setContent(`> Panels: **${panelCount}/${MAX_TICKET_PANELS}**`),
        )
        .setThumbnailAccessory(thumb(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  if (hasPanels) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **Your Panels**'),
      new TextDisplayBuilder().setContent(
        `> You have **${panelCount}** panel${panelCount === 1 ? '' : 's'} configured.\n> Use \`/ticket settings\` to manage them.`,
      ),
    );
  } else {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **No Panels Yet**'),
      new TextDisplayBuilder().setContent(
        `> You haven't created any ticket panels yet.\n> Click the Setup button below to create your first panel!`,
      ),
    );
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:setup_panel')
          .setLabel('Setup New Panel')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(panelCount >= MAX_TICKET_PANELS),
      ),
    );

  return container;
}

export function buildPanelTypeUI(avatar: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Select Panel Type**'),
          new TextDisplayBuilder().setContent(
            `> Choose the type of panel you want to create.\n> Each type has different interaction styles for users.`,
          ),
        )
        .setThumbnailAccessory(thumb(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `> **Button Panel**\n> Users click buttons to create tickets.\n> Best for a few ticket categories.`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:panel_type_button')
          .setLabel('Button Panel')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `> **Select Menu Panel**\n> Users choose from a dropdown menu.\n> Best for categories with descriptions.`,
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:panel_type_select')
          .setLabel('Select Menu Panel')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}

export function buildOpenModeUI(avatar: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **How should tickets open?**'),
          new TextDisplayBuilder().setContent(
            `> Choose whether new tickets become **threads** under the panel channel, or separate **text channels**.`,
          ),
        )
        .setThumbnailAccessory(thumb(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `> **Threads** — Opens as a thread under the panel channel (like \`Ticket-569\` under \`#create-ticket\`).`,
          `> **Channels** — Creates a new private text channel in a category.`,
        ].join('\n'),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:open_mode_thread')
          .setLabel('Open as Threads')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('ticket:open_mode_channel')
          .setLabel('Open as Channels')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}

function formatItemList(items: TicketItemDraft[]) {
  if (!items.length) return null;
  return items
    .map((item, i) => {
      const em = item.emoji ? `${item.emoji} ` : '';
      return `> **${i + 1}.** ${em}${item.label}`;
    })
    .join('\n');
}

function appendPreviewSelect(container: ContainerBuilder, items: TicketItemDraft[]) {
  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('- **Preview:**'))
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('ticket:preview_select')
          .setPlaceholder('Select a ticket category')
          .setDisabled(true)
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

function appendPreviewButtons(container: ContainerBuilder, items: TicketItemDraft[]) {
  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent('- **Preview:**'))
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        ...items.map((item) => {
          const btn = new ButtonBuilder()
            .setCustomId(`ticket:preview_btn:${item.categoryName}`)
            .setLabel(item.label)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);
          if (item.emoji) btn.setEmoji(item.emoji);
          return btn;
        }),
      ),
    );
}

function appendEditorActions(
  container: ContainerBuilder,
  kind: 'button' | 'select',
  canAdd: boolean,
  canRemove: boolean,
  canContinue: boolean,
) {
  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(kind === 'button' ? 'ticket:add_button' : 'ticket:add_option')
          .setLabel(kind === 'button' ? 'Add Button' : 'Add Option')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(!canAdd),
        new ButtonBuilder()
          .setCustomId(kind === 'button' ? 'ticket:remove_button' : 'ticket:remove_option')
          .setLabel(kind === 'button' ? 'Remove Button' : 'Remove Option')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(!canRemove),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(kind === 'button' ? 'ticket:continue_button' : 'ticket:continue_select')
          .setLabel('Continue')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(!canContinue),
      ),
    );
}

export function buildButtonPanelEditorUI(items: TicketItemDraft[], avatar: string) {
  const count = items.length;
  const canContinue = count > 0;
  const canAdd = count < MAX_PANEL_ITEMS;
  const canRemove = count > 0;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Button Panel Editor**'),
          new TextDisplayBuilder().setContent(`> Buttons: **${count}/${MAX_PANEL_ITEMS}**`),
        )
        .setThumbnailAccessory(thumb(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  if (count === 0) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **No Buttons Yet**'),
      new TextDisplayBuilder().setContent(`> Add buttons to your panel using the button below.`),
    );
    appendEditorActions(container, 'button', canAdd, canRemove, canContinue);
  } else {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **Configured Buttons:**'),
      new TextDisplayBuilder().setContent(formatItemList(items)!),
    );
    appendPreviewButtons(container, items);
    appendEditorActions(container, 'button', canAdd, canRemove, canContinue);
  }

  return container;
}

export function buildSelectMenuPanelEditorUI(items: TicketItemDraft[], avatar: string) {
  const count = items.length;
  const canContinue = count > 0;
  const canAdd = count < MAX_PANEL_ITEMS;
  const canRemove = count > 0;

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Select Menu Panel Editor**'),
          new TextDisplayBuilder().setContent(`> Options: **${count}/${MAX_PANEL_ITEMS}**`),
        )
        .setThumbnailAccessory(thumb(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  if (count === 0) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **No Options Yet**'),
      new TextDisplayBuilder().setContent(`> Add options to your panel using the button below.`),
    );
    appendEditorActions(container, 'select', canAdd, canRemove, canContinue);
  } else {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent('- **Configured Options:**'),
      new TextDisplayBuilder().setContent(formatItemList(items)!),
    );
    appendPreviewSelect(container, items);
    appendEditorActions(container, 'select', canAdd, canRemove, canContinue);
  }

  return container;
}

export function buildChannelConfigUI(session: import('@/ticket/types').TicketSetupSession, avatar: string) {
  const channelLine = (label: string, id?: string) =>
    id ?
      `> ${icons.tick} **${label}:** <#${id}>`
    : `> ${icons.warn} **${label}:** Not selected`;

  const roles =
    session.supportRoleIds?.length ?
      session.supportRoleIds.map((id) => `<@&${id}>`).join(', ')
    : null;
  const rolesLine =
    roles ?
      `> ${icons.tick} **Support Roles:** ${roles}`
    : `> ${icons.warn} **Support Roles:** Not selected`;

  const openMode = session.openMode === 'thread' ? 'thread' : 'channel';
  const modeLine =
    openMode === 'thread'
      ? `> ${icons.tick} **Open mode:** Threads (under panel channel)`
      : `> ${icons.tick} **Open mode:** Separate channels`;

  const nameLine = session.panelName?.trim()
    ? `> ${icons.tick} **Panel name:** \`${session.panelName.trim()}\``
    : `> ${icons.warn} **Panel name:** Not set (required)`;

  const requiredReady = Boolean(
    session.panelChannelId &&
      session.transcriptChannelId &&
      session.logChannelId &&
      session.panelName?.trim() &&
      (openMode === 'thread' || session.ticketCategoryId),
  );

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Channel Configuration**'),
          new TextDisplayBuilder().setContent(
            openMode === 'thread'
              ? `> Threads open under the **panel channel**. Category is optional.`
              : `> Configure where the panel is sent and where ticket channels are created.`,
          ),
        )
        .setThumbnailAccessory(thumb(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          modeLine,
          nameLine,
          channelLine('Panel Channel', session.panelChannelId),
          openMode === 'channel'
            ? channelLine('Ticket Category', session.ticketCategoryId)
            : `> ${icons.info} **Ticket Category:** Not needed for threads`,
          channelLine('Transcript Channel', session.transcriptChannelId),
          channelLine('Log Channel', session.logChannelId),
          rolesLine,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('ticket:cfg_panel_channel')
          .setPlaceholder('Select Panel Setup Channel...')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('ticket:cfg_ticket_category')
          .setPlaceholder(
            openMode === 'thread'
              ? 'Ticket Category (optional for threads)...'
              : 'Select Ticket Category...',
          )
          .addChannelTypes(ChannelType.GuildCategory),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('ticket:cfg_transcript_channel')
          .setPlaceholder('Select Transcript Channel...')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('ticket:cfg_log_channel')
          .setPlaceholder('Select Log Channel...')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId('ticket:cfg_support_roles')
          .setPlaceholder('Select Support Roles (optional)...')
          .setMinValues(0)
          .setMaxValues(10),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:set_panel_name')
          .setLabel('Set Panel Name')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('ticket:continue_message_editor')
          .setLabel('Continue to Message Editor')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(!requiredReady),
      ),
    );
}

export function buildCustomizeMessagesUI(session: TicketSetupSession, avatar: string) {
  const panelStatus =
    session.panelMessageCustomized ?
      `${icons.tick} Panel Message (Customized)`
    : `${icons.warn} Panel Message (Using Default)`;

  const imageStatus =
    session.panelImageUrl?.trim() ?
      `${icons.tick} Panel Image (Set)`
    : `${icons.warn} Panel Image (None)`;

  const systemStatus =
    session.systemMessageCustomized ?
      `${icons.tick} System Message (Customized)`
    : `${icons.warn} System Message (Using Default)`;

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Customize Messages**'),
          new TextDisplayBuilder().setContent(
            `> Customize the panel message and system message before sending.`,
          ),
        )
        .setThumbnailAccessory(thumb(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Panel Message** – Title/description on the public panel users click.`,
          `**System Message** – Body inside the ticket when it opens (not fixed — you set this).`,
          `**Send Panel** – Publish with the current configuration.`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`> ${panelStatus}`),
      new TextDisplayBuilder().setContent(`> ${imageStatus}`),
      new TextDisplayBuilder().setContent(`> ${systemStatus}`),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:edit_panel_message')
          .setLabel('Edit Panel Message')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('ticket:edit_system_message')
          .setLabel('Edit System Message')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:send_panel')
          .setLabel('Send Panel')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}

/** @deprecated use buildCustomizeMessagesUI */
export const buildMessageEditorUI = buildCustomizeMessagesUI;
