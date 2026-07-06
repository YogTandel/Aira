import { canAccessTicket } from '@/ticket/access';
import { buildChannelTranscript } from '@/ticket/transcript';
import { requireTicketChannel } from '@/commands/ticket/utils/requireTicket';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  const ticket = await requireTicketChannel(interaction, true);
  if (!ticket) return;

  const isStaff = canAccessTicket(interaction.member, ticket);
  const isOpener = ticket.openerId === interaction.user.id;

  if (!isStaff && !isOpener) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} You cannot request a transcript for this ticket.`, true),
    );
  }

  await interaction.deferReply({ ephemeral: !isStaff });

  const file = await buildChannelTranscript(interaction.channel, {
    openerId: ticket.openerId,
    categoryName: ticket.categoryName,
    openedAt: ticket.openedAt,
  });

  const payload = {
    content: `${icons.tick} Transcript for **#${interaction.channel.name}**`,
    files: [file],
  };

  if (isStaff && !isOpener) {
    await interaction.editReply(payload);
    try {
      const opener = await interaction.client.users.fetch(ticket.openerId);
      await opener.send(payload);
    } catch {
      // ignore
    }
    return;
  }

  return interaction.editReply(payload);
}
