import {
  ChannelType,
  MessageFlags,
  OverwriteType,
  PermissionFlagsBits,
} from 'discord.js';

import {
  buildPublicPanelMessage,
  mapPanelItemsToDrafts,
} from '@/commands/ticket/ui/PanelUI';
import {
  createTicket,
  getGuildSettings,
  getOpenTicketForUser,
  getPanelByMessageId,
  getPanelItems,
  nextTicketNumber,
} from '@/ticket/db/ticketDb';
import { formatTicketChannelName, findPanelItem } from '@/ticket/naming';
import {
  DEFAULT_PANEL_DESCRIPTION,
  DEFAULT_PANEL_TITLE,
  DEFAULT_SYSTEM_MESSAGE,
} from '@/ticket/types';
import type { TicketPanelType } from '@/ticket/types';
import { buildTicketWelcomeMessage } from '@/ticket/ticketControls';
import { parseSupportRoles, sendTicketLog } from '@/ticket/ticketLog';
import { buildSimpleUI } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

/** Re-edit the panel message so the select menu clears the chosen option. */
async function resetPanelSelectMenu(interaction: any, panel: any, items: any[]) {
  if (panel.panelType !== 'select') return;
  if (!interaction.message?.editable) return;

  try {
    const payload = buildPublicPanelMessage(
      (panel.panelType as TicketPanelType) || 'select',
      mapPanelItemsToDrafts(items),
      panel.title || DEFAULT_PANEL_TITLE,
      panel.description || DEFAULT_PANEL_DESCRIPTION,
      panel.panelImageUrl || undefined,
      `${interaction.guild?.name ?? 'Server'} Tickets`,
    );
    await interaction.message.edit({
      embeds: payload.embeds,
      components: payload.components,
    });
  } catch {
    // ignore — selection may linger until next resend
  }
}

export async function openTicketFromPanel(interaction: any, categoryName: string) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildSimpleUI(`${icons.cross} Tickets only work in servers.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const panelMessageId = interaction.message?.id;
  if (!panelMessageId) {
    return interaction.reply({
      components: [buildSimpleUI(`${icons.cross} Could not resolve ticket panel.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const panel = await getPanelByMessageId(interaction.guild.id, panelMessageId);
  if (!panel) {
    return interaction.reply({
      components: [buildSimpleUI(`${icons.cross} Ticket panel not found.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const items = await getPanelItems(panel.id);
  const item = findPanelItem(items, categoryName);
  if (!item) {
    await resetPanelSelectMenu(interaction, panel, items);
    return interaction.reply({
      components: [buildSimpleUI(`${icons.cross} Unknown ticket category.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const existing = await getOpenTicketForUser(interaction.guild.id, interaction.user.id);
  if (existing) {
    await resetPanelSelectMenu(interaction, panel, items);
    return interaction.reply({
      components: [
        buildSimpleUI(
          `${icons.cross} You already have an open ticket: <#${existing.channelId}>`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  // Clear the dropdown selection so it doesn't stay on the chosen option
  await resetPanelSelectMenu(interaction, panel, items);

  const settings = await getGuildSettings(interaction.guild.id);
  const number = await nextTicketNumber(interaction.guild.id);
  const username = interaction.user.username.replace(/[^a-z0-9]/gi, '').slice(0, 20) || 'user';

  const channelName = formatTicketChannelName(settings.namingFormat, {
    number,
    username,
    category: categoryName,
    userId: interaction.user.id,
  });

  const ticketName = channelName || `Ticket-${number}`;
  const supportRoleIds = parseSupportRoles(panel.supportRoleIds);
  const openMode = panel.openMode === 'thread' ? 'thread' : 'channel';

  const panelChannel = await interaction.guild.channels.fetch(panel.channelId!).catch(() => null);
  if (!panelChannel) {
    return interaction.editReply({
      components: [buildSimpleUI(`${icons.cross} Panel channel no longer exists.`)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  let ticketChannel: any;

  if (openMode === 'thread') {
    if (!panelChannel.isTextBased?.() || !('threads' in panelChannel)) {
      return interaction.editReply({
        components: [
          buildSimpleUI(`${icons.cross} Panel channel cannot host threads.`),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    try {
      ticketChannel = await panelChannel.threads.create({
        name: ticketName.slice(0, 100),
        autoArchiveDuration: 10080,
        type: ChannelType.PrivateThread,
        invitable: false,
        reason: `Ticket opened by ${interaction.user.tag}`,
      });
    } catch {
      ticketChannel = await panelChannel.threads.create({
        name: ticketName.slice(0, 100),
        autoArchiveDuration: 10080,
        type: ChannelType.PublicThread,
        reason: `Ticket opened by ${interaction.user.tag}`,
      });
    }

    await ticketChannel.members.add(interaction.user.id).catch(() => null);
  } else {
    const parentId =
      panel.ticketCategoryId ??
      (panelChannel.type === ChannelType.GuildText ? panelChannel.parentId : null);

    const permissionOverwrites: any[] = [
      {
        id: interaction.guild.id,
        deny: [PermissionFlagsBits.ViewChannel],
      },
      {
        id: interaction.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.AttachFiles,
          PermissionFlagsBits.ReadMessageHistory,
        ],
        type: OverwriteType.Member,
      },
      {
        id: interaction.client.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ManageChannels,
          PermissionFlagsBits.ManageThreads,
          PermissionFlagsBits.ReadMessageHistory,
        ],
        type: OverwriteType.Member,
      },
    ];

    for (const roleId of supportRoleIds) {
      permissionOverwrites.push({
        id: roleId,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
        ],
        type: OverwriteType.Role,
      });
    }

    ticketChannel = await interaction.guild.channels.create({
      name: ticketName.slice(0, 100),
      type: ChannelType.GuildText,
      parent: parentId ?? undefined,
      permissionOverwrites,
      reason: `Ticket opened by ${interaction.user.tag}`,
    });
  }

  await createTicket({
    guildId: interaction.guild.id,
    channelId: ticketChannel.id,
    openerId: interaction.user.id,
    categoryName,
    panelId: panel.id,
  });

  // System Message (panel) is the ticket-open embed body.
  // Per-category custom message overrides it when set on a button/option.
  const welcome =
    item.customMessage?.trim() ||
    panel.systemMessage?.trim() ||
    DEFAULT_SYSTEM_MESSAGE;

  const body = welcome.replaceAll('{user}', `<@${interaction.user.id}>`);

  await ticketChannel.send(
    buildTicketWelcomeMessage({
      openerId: interaction.user.id,
      supportRoleIds,
      categoryLabel: item.label,
      categoryEmoji: item.emoji || undefined,
      body,
      ticketName,
      channelId: ticketChannel.id,
    }),
  );

  await sendTicketLog({
    guild: interaction.guild,
    panelId: panel.id,
    logChannelId: panel.logChannelId,
    event: 'open',
    ticketChannel,
    openerId: interaction.user.id,
    categoryName: item.label,
    actorId: interaction.user.id,
    extra: `Mode: **${openMode}** · Panel: **${panel.name || panel.title || 'Panel'}**`,
  });

  return interaction.editReply({
    components: [
      buildSimpleUI(`${icons.tick} Ticket created: ${ticketChannel}`),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
