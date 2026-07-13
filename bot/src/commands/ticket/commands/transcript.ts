import { canAccessTicket } from '@/ticket/access';
import { getPanelById } from '@/ticket/db/ticketDb';
import { buildChannelTranscript, countChannelMessages } from '@/ticket/transcript';
import { buildTranscriptMessagePayload, cloneAttachment } from '@/ticket/ui/TranscriptUI';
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

  const [file, messageCount] = await Promise.all([
    buildChannelTranscript(interaction.channel, {
      openerId: ticket.openerId,
      categoryName: ticket.categoryName,
      openedAt: ticket.openedAt,
    }),
    countChannelMessages(interaction.channel),
  ]);

  let openerTag = ticket.openerId;
  try {
    const opener = await interaction.client.users.fetch(ticket.openerId);
    openerTag = opener.username ?? opener.globalName ?? ticket.openerId;
  } catch {
    // keep id
  }

  const status = ticket.status === 'closed' ? ('closed' as const) : ('open' as const);
  const base = {
    guild: interaction.guild,
    channel: interaction.channel,
    ticketId: ticket.id,
    openerId: ticket.openerId,
    openerTag,
    claimedByTag: null as string | null,
    status,
    messageCount,
  };

  await interaction.editReply(
    buildTranscriptMessagePayload({
      ...base,
      htmlFile: cloneAttachment(file),
      extraLines: [`**Requested by:** <@${interaction.user.id}>`],
    }),
  );

  let dmOk = false;
  try {
    const opener = await interaction.client.users.fetch(ticket.openerId);
    await opener.send(
      buildTranscriptMessagePayload({
        ...base,
        htmlFile: cloneAttachment(file),
      }),
    );
    dmOk = true;
  } catch {
    // DMs disabled
  }

  if (ticket.panelId) {
    try {
      const panel = await getPanelById(interaction.guild.id, ticket.panelId);
      const logId = panel?.transcriptChannelId;
      if (logId) {
        const logChannel = await interaction.guild.channels.fetch(logId).catch(() => null);
        if (logChannel?.isTextBased?.()) {
          await logChannel.send(
            buildTranscriptMessagePayload({
              ...base,
              htmlFile: cloneAttachment(file),
              extraLines: [`**Requested by:** <@${interaction.user.id}>`],
            }),
          );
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
