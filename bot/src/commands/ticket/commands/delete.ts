import { MessageFlags } from 'discord.js';

import { canManageTicketAdmin } from '@/ticket/access';
import { requireTicketChannel } from '@/commands/ticket/utils/requireTicket';
import { buildDeleteConfirmControls } from '@/ticket/ticketControls';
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

  return interaction.reply({
    ...buildDeleteConfirmControls(interaction.channel.id),
    flags: MessageFlags.Ephemeral,
  });
}
