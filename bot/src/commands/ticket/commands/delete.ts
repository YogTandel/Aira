import { canManageTicketAdmin } from '@/ticket/access';
import { deleteTicketRecord } from '@/ticket/db/ticketDb';
import { requireTicketChannel } from '@/commands/ticket/utils/requireTicket';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  const ticket = await requireTicketChannel(interaction, true);
  if (!ticket) return;

  if (!canManageTicketAdmin(interaction.member)) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You need staff permissions to delete tickets.`, true),
    );
  }

  if (ticket.status !== 'closed') {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Close the ticket first with \`/ticket close\`.`, true),
    );
  }

  await interaction.reply(
    buildSimpleReply(`${icons.tick} Deleting this ticket channel…`),
  );

  await deleteTicketRecord(interaction.channel.id);
  await interaction.channel.delete(`Ticket deleted by ${interaction.user.tag}`);
}
