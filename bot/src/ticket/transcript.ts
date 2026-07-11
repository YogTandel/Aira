import { AttachmentBuilder } from 'discord.js';
import {
  createTranscript,
  ExportReturnType,
} from 'discord-html-transcripts';

export type TranscriptMeta = {
  openerId: string;
  categoryName: string;
  openedAt: string;
};

/**
 * Build a Discord-looking HTML transcript (discord-html-transcripts /
 * @derockdev/discord-components), as a .html attachment for DMs / logs.
 */
export async function buildChannelTranscript(
  channel: any,
  _ticket: TranscriptMeta,
): Promise<AttachmentBuilder> {
  const filename = `transcript-${sanitizeFilename(channel.name || channel.id)}.html`;

  const attachment = await createTranscript(channel, {
    limit: -1,
    returnType: ExportReturnType.Attachment,
    filename,
    saveImages: false,
    poweredBy: true,
    hydrate: true,
    footerText: 'Exported {number} message{s}',
  });

  return attachment as AttachmentBuilder;
}

function sanitizeFilename(name: string) {
  return name.replace(/[^\w.\-]+/g, '_').slice(0, 80) || 'ticket';
}

/** Send HTML transcript to opener DM (and optionally a log channel). */
export async function deliverTranscript(opts: {
  client: any;
  guild: any;
  channel: any;
  ticket: TranscriptMeta & { panelId?: string | null };
  file: AttachmentBuilder;
  closedById?: string;
  transcriptChannelId?: string | null;
}) {
  const { client, guild, channel, ticket, file, closedById, transcriptChannelId } = opts;

  const summary = [
    `**Ticket transcript**`,
    `> **Server:** ${guild?.name ?? 'Unknown'}`,
    `> **Channel:** #${channel?.name ?? 'ticket'}`,
    `> **Category:** ${ticket.categoryName}`,
    closedById ? `> **Closed by:** <@${closedById}>` : null,
    `> Open the attached **.html** file in a browser to view the full chat.`,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const opener = await client.users.fetch(ticket.openerId);
    await opener.send({
      content: `Your ticket in **${guild.name}** was closed.\n\n${summary}`,
      files: [file],
    });
  } catch {
    // DMs disabled
  }

  if (transcriptChannelId) {
    try {
      const logChannel = await guild.channels.fetch(transcriptChannelId).catch(() => null);
      if (logChannel?.isTextBased?.()) {
        await logChannel.send({
          content: `${summary}\n> **Opener:** <@${ticket.openerId}>`,
          files: [file],
        });
      }
    } catch {
      // ignore log failures
    }
  }
}
