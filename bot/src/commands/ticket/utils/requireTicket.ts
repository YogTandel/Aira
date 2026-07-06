import { getTicketByChannel } from '@/ticket/db/ticketDb';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function requireOpenTicket(interaction: any) {
  if (!interaction.guild || !interaction.channel) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This command only works in a server channel.`, true),
    );
    return null;
  }

  const ticket = await getTicketByChannel(interaction.channel.id);
  if (!ticket) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This is not a ticket channel.`, true),
    );
    return null;
  }

  if (ticket.status !== 'open') {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This ticket is already closed.`, true),
    );
    return null;
  }

  return ticket;
}

export async function requireTicketChannel(interaction: any, allowClosed = false) {
  if (!interaction.guild || !interaction.channel) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This command only works in a server channel.`, true),
    );
    return null;
  }

  const ticket = await getTicketByChannel(interaction.channel.id);
  if (!ticket) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This is not a ticket channel.`, true),
    );
    return null;
  }

  if (!allowClosed && ticket.status !== 'open') {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This ticket is already closed.`, true),
    );
    return null;
  }

  return ticket;
}
