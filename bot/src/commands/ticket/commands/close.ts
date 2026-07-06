import { canAccessTicket, canManageTicketAdmin } from '@/ticket/access';
import { bumpStaffClosed, closeTicket } from '@/ticket/db/ticketDb';
import { buildChannelTranscript } from '@/ticket/transcript';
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

  await interaction.deferReply();

  const file = await buildChannelTranscript(interaction.channel, {
    openerId: ticket.openerId,
    categoryName: ticket.categoryName,
    openedAt: ticket.openedAt,
  });

  await closeTicket(interaction.channel.id, interaction.user.id);
  if (canManageTicketAdmin(interaction.member)) {
    await bumpStaffClosed(interaction.guild.id, interaction.user.id);
  }

  await interaction.channel.permissionOverwrites.edit(ticket.openerId, {
    SendMessages: false,
    AddReactions: false,
  });

  const closedName = interaction.channel.name.startsWith('closed-')
    ? interaction.channel.name
    : `closed-${interaction.channel.name}`.slice(0, 100);
  await interaction.channel.setName(closedName).catch(() => {});

  await interaction.channel.send({
    content: `${icons.tick} Ticket closed by <@${interaction.user.id}>.`,
    files: [file],
  });

  try {
    const opener = await interaction.client.users.fetch(ticket.openerId);
    await opener.send({
      content: `Your ticket in **${interaction.guild.name}** was closed.`,
      files: [file],
    });
  } catch {
    // DMs disabled
  }

  return interaction.editReply(
    buildSimpleReply(`${icons.tick} Ticket closed and transcript uploaded.`),
  );
}
