import { MessageFlags } from 'discord.js';

import { canAccessTicket, canManageTicketAdmin } from '@/ticket/access';
import {
  bumpStaffClosed,
  closeTicket,
  deleteTicketRecord,
  getPanelById,
  getTicketByChannel,
} from '@/ticket/db/ticketDb';
import { buildChannelTranscript, deliverTranscript } from '@/ticket/transcript';
import { buildClosedTicketControls, buildDeleteConfirmControls } from '@/ticket/ticketControls';
import { sendTicketLog } from '@/ticket/ticketLog';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

async function resolveTicketChannel(interaction: any, channelId: string) {
  if (interaction.channel?.id === channelId) return interaction.channel;
  return interaction.guild?.channels.fetch(channelId).catch(() => null);
}

export async function handleTicketControlButton(interaction: any): Promise<boolean> {
  const id = interaction.customId as string;
  if (
    !id.startsWith('ticket:close_btn:') &&
    !id.startsWith('ticket:delete_btn:') &&
    !id.startsWith('ticket:delete_confirm:') &&
    !id.startsWith('ticket:delete_cancel:')
  ) {
    return false;
  }

  if (!interaction.guild) {
    await interaction.reply(buildSimpleReply(`${icons.cross} This only works in a server.`, true));
    return true;
  }

  const channelId = id.split(':').slice(2).join(':');
  const ticket = await getTicketByChannel(channelId);
  if (!ticket) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Ticket not found.`, true));
    return true;
  }

  const channel = await resolveTicketChannel(interaction, channelId);
  if (!channel) {
    await interaction.reply(buildSimpleReply(`${icons.cross} Ticket channel not found.`, true));
    return true;
  }

  // ── Close ──────────────────────────────────────────────────────────────
  if (id.startsWith('ticket:close_btn:')) {
    if (!canAccessTicket(interaction.member, ticket)) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} You cannot close this ticket.`, true),
      );
      return true;
    }

    if (ticket.status === 'closed') {
      await interaction.reply({
        ...buildClosedTicketControls(channelId),
        flags: MessageFlags.Ephemeral,
      });
      return true;
    }

    await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

    const { file, buffer } = await buildChannelTranscript(channel, {
      openerId: ticket.openerId,
      categoryName: ticket.categoryName,
      openedAt: ticket.openedAt,
    });

    let transcriptChannelId: string | null = null;
    let panel: Awaited<ReturnType<typeof getPanelById>> | null = null;
    if (ticket.panelId) {
      panel = await getPanelById(interaction.guild.id, ticket.panelId);
      transcriptChannelId = panel?.transcriptChannelId ?? null;
    }

    await closeTicket(channelId, interaction.user.id);
    if (canManageTicketAdmin(interaction.member)) {
      await bumpStaffClosed(interaction.guild.id, interaction.user.id);
    }

    await deliverTranscript({
      client: interaction.client,
      guild: interaction.guild,
      channel,
      ticket: {
        id: ticket.id,
        openerId: ticket.openerId,
        categoryName: ticket.categoryName,
        openedAt: ticket.openedAt,
        status: 'closed',
        panelId: ticket.panelId,
      },
      file,
      htmlBuffer: buffer,
      closedById: interaction.user.id,
      transcriptChannelId,
    });

    await sendTicketLog({
      guild: interaction.guild,
      panelId: ticket.panelId,
      logChannelId: panel?.logChannelId,
      event: 'close',
      ticketChannel: channel,
      openerId: ticket.openerId,
      categoryName: ticket.categoryName,
      actorId: interaction.user.id,
    });

    // Disable the original Close button on the welcome message if possible
    try {
      if (interaction.message?.editable) {
        await interaction.message.edit({ components: [] }).catch(() => null);
      }
    } catch {
      // ignore
    }

    await channel.send(buildClosedTicketControls(channelId));

    // Reply before archive — Discord rejects interaction callbacks on archived threads (50083).
    await interaction.editReply(
      buildSimpleReply(`${icons.tick} Ticket closed. Transcript card sent to the opener’s DMs.`),
    );

    // Lock / archive after posting delete controls (archived threads can't receive messages)
    if (channel.isThread?.()) {
      await channel.setLocked(true).catch(() => null);
      await channel.setArchived(true).catch(() => null);
    } else {
      await channel.permissionOverwrites
        ?.edit(ticket.openerId, { SendMessages: false, AddReactions: false })
        .catch(() => null);
      if (!channel.name?.startsWith('closed-')) {
        await channel.setName(`closed-${channel.name}`.slice(0, 100)).catch(() => null);
      }
    }

    return true;
  }

  // ── Delete prompt ──────────────────────────────────────────────────────
  if (id.startsWith('ticket:delete_btn:')) {
    if (!canManageTicketAdmin(interaction.member)) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Only staff can delete tickets.`, true),
      );
      return true;
    }

    await interaction.reply({
      ...buildDeleteConfirmControls(channelId),
      flags: MessageFlags.Ephemeral,
    });
    return true;
  }

  // ── Delete cancel ──────────────────────────────────────────────────────
  if (id.startsWith('ticket:delete_cancel:')) {
    await interaction.update({
      content: `${icons.tick} Delete cancelled.`,
      embeds: [],
      components: [],
    });
    return true;
  }

  // ── Delete confirm ─────────────────────────────────────────────────────
  if (id.startsWith('ticket:delete_confirm:')) {
    if (!canManageTicketAdmin(interaction.member)) {
      await interaction.reply(
        buildSimpleReply(`${icons.cross} Only staff can delete tickets.`, true),
      );
      return true;
    }

    await interaction.update({
      content: `${icons.loading} Deleting ticket…`,
      embeds: [],
      components: [],
    });

    let panel: Awaited<ReturnType<typeof getPanelById>> | null = null;
    if (ticket.panelId) {
      panel = await getPanelById(interaction.guild.id, ticket.panelId);
    }

    if (channel.isThread?.() && channel.archived) {
      await channel.setArchived(false).catch(() => null);
    }

    await sendTicketLog({
      guild: interaction.guild,
      panelId: ticket.panelId,
      logChannelId: panel?.logChannelId,
      event: 'delete',
      ticketChannel: channel,
      openerId: ticket.openerId,
      categoryName: ticket.categoryName,
      actorId: interaction.user.id,
    });

    await deleteTicketRecord(channelId);
    await channel.delete(`Ticket deleted by ${interaction.user.tag}`).catch(() => null);
    return true;
  }

  return false;
}
