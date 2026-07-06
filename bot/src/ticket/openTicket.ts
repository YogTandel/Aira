import {
  ChannelType,
  MessageFlags,
  OverwriteType,
  PermissionFlagsBits,
} from 'discord.js';

import {
  createTicket,
  getGuildSettings,
  getOpenTicketForUser,
  getPanelByMessageId,
  getPanelItems,
  nextTicketNumber,
} from '@/ticket/db/ticketDb';
import { formatTicketChannelName, findPanelItem } from '@/ticket/naming';
import { DEFAULT_SYSTEM_MESSAGE } from '@/ticket/types';
import { buildSimpleUI } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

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
    return interaction.reply({
      components: [buildSimpleUI(`${icons.cross} Unknown ticket category.`)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const existing = await getOpenTicketForUser(interaction.guild.id, interaction.user.id);
  if (existing) {
    return interaction.reply({
      components: [
        buildSimpleUI(
          `${icons.cross} You already have an open ticket: <#${existing.channelId}>`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ ephemeral: true });

  const settings = await getGuildSettings(interaction.guild.id);
  const number = await nextTicketNumber(interaction.guild.id);
  const username = interaction.user.username.replace(/[^a-z0-9]/gi, '').slice(0, 20) || 'user';

  const channelName = formatTicketChannelName(settings.namingFormat, {
    number,
    username,
    category: categoryName,
    userId: interaction.user.id,
  });

  const panelChannel = await interaction.guild.channels.fetch(panel.channelId!).catch(() => null);
  const parentId =
    panel.ticketCategoryId ??
    (panelChannel?.type === ChannelType.GuildText ? panelChannel.parentId : null);

  let supportRoleIds: string[] = [];
  if (panel.supportRoleIds) {
    try {
      const parsed = JSON.parse(panel.supportRoleIds);
      if (Array.isArray(parsed)) supportRoleIds = parsed.map(String);
    } catch {
      // ignore
    }
  }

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

  const channel = await interaction.guild.channels.create({
    name: channelName || `ticket-${number}`,
    type: ChannelType.GuildText,
    parent: parentId ?? undefined,
    permissionOverwrites,
    reason: `Ticket opened by ${interaction.user.tag}`,
  });

  await createTicket({
    guildId: interaction.guild.id,
    channelId: channel.id,
    openerId: interaction.user.id,
    categoryName,
    panelId: panel.id,
  });

  const welcome =
    item.customMessage?.trim() ||
    panel.systemMessage?.trim() ||
    DEFAULT_SYSTEM_MESSAGE;

  await channel.send({
    components: [
      buildSimpleUI(
        `${icons.ticket} **${item.label}**\n\n${welcome.replace('{user}', interaction.user.toString())}`,
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });

  return interaction.editReply({
    components: [
      buildSimpleUI(`${icons.tick} Ticket created: <#${channel.id}>`),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
