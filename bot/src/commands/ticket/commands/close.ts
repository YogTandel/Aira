import { MessageFlags } from 'discord.js';

import { canAccessTicket, canManageTicketAdmin } from '@/ticket/access';
import { bumpStaffClosed, closeTicket, getPanelById } from '@/ticket/db/ticketDb';
import { buildChannelTranscript, deliverTranscript } from '@/ticket/transcript';
import { buildClosedTicketControls } from '@/ticket/ticketControls';
import { sendTicketLog } from '@/ticket/ticketLog';
import { requireOpenTicket } from '@/commands/ticket/utils/requireTicket';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  const ticket = await requireOpenTicket(interaction);
  if (!ticket) return;

  if (!canAccessTicket(interaction.member, ticket)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot close this ticket.`, true),
    );
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const channel = interaction.channel;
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

  await closeTicket(channel.id, interaction.user.id);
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

  await channel.send(buildClosedTicketControls(channel.id));

  // Reply before archive — Discord rejects interaction callbacks on archived threads (50083).
  await interaction.editReply(
    buildSimpleReply(`${icons.tick} Ticket closed — transcript card sent in DM.`),
  );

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
}
