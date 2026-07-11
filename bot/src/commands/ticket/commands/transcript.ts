import { canAccessTicket } from '@/ticket/access';
import { getPanelById } from '@/ticket/db/ticketDb';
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

  await interaction.editReply({
    content: `${icons.tick} HTML transcript for **#${interaction.channel.name}** — open the **.html** file in a browser.`,
    files: [file],
  });

  // Always DM opener with HTML (same as close flow)
  let dmOk = false;
  try {
    const opener = await interaction.client.users.fetch(ticket.openerId);
    await opener.send({
      content: [
        `**Ticket transcript** — **${interaction.guild.name}**`,
        `> **Channel:** #${interaction.channel.name}`,
        `> **Category:** ${ticket.categoryName}`,
        `> Open the attached **.html** file in a browser to view the full chat.`,
      ].join('\n'),
      files: [file],
    });
    dmOk = true;
  } catch {
    // DMs disabled
  }

  // Staff log channel from panel settings
  if (ticket.panelId) {
    try {
      const panel = await getPanelById(interaction.guild.id, ticket.panelId);
      const logId = panel?.transcriptChannelId;
      if (logId) {
        const logChannel = await interaction.guild.channels.fetch(logId).catch(() => null);
        if (logChannel?.isTextBased?.()) {
          await logChannel.send({
            content: [
              `**Ticket transcript**`,
              `> **Channel:** #${interaction.channel.name}`,
              `> **Category:** ${ticket.categoryName}`,
              `> **Opener:** <@${ticket.openerId}>`,
              `> **Requested by:** <@${interaction.user.id}>`,
            ].join('\n'),
            files: [file],
          });
        }
      }
    } catch {
      // ignore
    }
  }

  if (!dmOk && isStaff) {
    await interaction.followUp(
      buildSimpleReply(
        `${icons.warn} Could not DM the opener (DMs closed). Transcript is still attached above.`,
        true,
      ),
    );
  }
}
