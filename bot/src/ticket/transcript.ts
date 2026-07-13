import { AttachmentBuilder } from 'discord.js';
import { createTranscript, ExportReturnType } from 'discord-html-transcripts';

import {
  buildClosedTicketDmPayload,
  buildTicketRatingSelectPayload,
  buildTranscriptMessagePayload,
  cloneAttachment,
  transcriptShortId,
} from '@/ticket/ui/TranscriptUI';
import { saveTranscriptHtml } from '@/ticket/transcriptStore';
import { logger } from '@/utils/logger';

export type TranscriptMeta = {
  id: string;
  openerId: string;
  categoryName: string;
  openedAt: string;
  status?: 'open' | 'closed';
};

export type BuiltTranscript = {
  file: AttachmentBuilder;
  buffer: Buffer;
  filename: string;
};

/**
 * Build a Discord-looking HTML transcript (discord-html-transcripts /
 * @derockdev/discord-components), as a .html attachment for DMs / logs.
 */
export async function buildChannelTranscript(
  channel: any,
  _ticket: Pick<TranscriptMeta, 'openerId' | 'categoryName' | 'openedAt'>,
): Promise<BuiltTranscript> {
  const filename = `transcript-${sanitizeFilename(channel.name || channel.id)}.html`;

  const buffer = await createTranscript(channel, {
    limit: -1,
    returnType: ExportReturnType.Buffer,
    filename,
    saveImages: false,
    poweredBy: true,
    hydrate: true,
    footerText: 'Exported {number} message{s}',
  });

  return {
    file: new AttachmentBuilder(buffer, { name: filename }),
    buffer,
    filename,
  };
}

function sanitizeFilename(name: string) {
  return name.replace(/[^\w.\-]+/g, '_').slice(0, 80) || 'ticket';
}

export async function countChannelMessages(channel: any, max = 2_000): Promise<number> {
  let count = 0;
  let before: string | undefined;

  while (count < max) {
    const batch = await channel.messages
      .fetch({ limit: 100, ...(before ? { before } : {}) })
      .catch(() => null);
    if (!batch?.size) break;
    count += batch.size;
    before = batch.last()?.id;
    if (batch.size < 100) break;
  }

  return count;
}

async function resolveUserTag(client: any, userId: string) {
  try {
    const user = await client.users.fetch(userId);
    return user.username ?? user.globalName ?? userId;
  } catch {
    return userId;
  }
}

/**
 * Humans who participated in the ticket (opener + anyone who sent a message).
 * Bots are skipped.
 */
export async function collectTicketHumanParticipants(
  channel: any,
  openerId: string,
  maxMessages = 2_000,
): Promise<string[]> {
  const humanIds = new Set<string>();
  if (openerId) humanIds.add(openerId);

  let before: string | undefined;
  let scanned = 0;

  while (scanned < maxMessages) {
    const batch = await channel.messages
      .fetch({ limit: 100, ...(before ? { before } : {}) })
      .catch(() => null);
    if (!batch?.size) break;

    for (const message of batch.values()) {
      const author = message.author ?? message.member?.user;
      if (!author || author.bot || author.system) continue;
      humanIds.add(author.id);
    }

    scanned += batch.size;
    before = batch.last()?.id;
    if (batch.size < 100) break;
  }

  return [...humanIds];
}

async function dmTicketParticipant(
  client: any,
  userId: string,
  payload: Record<string, unknown>,
  ratingPayload?: Record<string, unknown>,
) {
  try {
    const user = await client.users.fetch(userId);
    if (user.bot) return;
    await user.send(payload);
    if (ratingPayload) {
      await user.send(ratingPayload).catch(() => null);
    }
  } catch {
    // DMs disabled / blocked
  }
}

async function persistTranscriptForWebsite(
  guildId: string,
  ticketId: string,
  buffer: Buffer,
) {
  const key = `${guildId}-${transcriptShortId(ticketId)}`;
  try {
    const filePath = await saveTranscriptHtml(key, buffer);
    logger.info(`[Ticket] Transcript saved for website: ${key} → ${filePath}`);
    return filePath;
  } catch (err) {
    logger.warn(
      `[Ticket] Failed to save transcript ${key}: ${(err as Error).message ?? err}`,
    );
    return null;
  }
}

/** Send Components V2 transcript card + HTML file to opener DM and optional log channel. */
export async function deliverTranscript(opts: {
  client: any;
  guild: any;
  channel: any;
  ticket: TranscriptMeta & { panelId?: string | null };
  file: AttachmentBuilder;
  /** Raw HTML buffer used to persist the website viewer copy. */
  htmlBuffer?: Buffer;
  closedById?: string;
  transcriptChannelId?: string | null;
  messageCount?: number;
  extraLines?: string[];
  /** When true (ticket close), DM uses closed card + rating select. */
  dmClosedUi?: boolean;
}) {
  const {
    client,
    guild,
    channel,
    ticket,
    file,
    htmlBuffer,
    closedById,
    transcriptChannelId,
    extraLines,
    dmClosedUi = Boolean(closedById),
  } = opts;

  if (htmlBuffer) {
    await persistTranscriptForWebsite(guild.id, ticket.id, htmlBuffer);
  }

  const [openerTag, closedByTag, messageCount, participantIds] = await Promise.all([
    resolveUserTag(client, ticket.openerId),
    closedById ? resolveUserTag(client, closedById) : Promise.resolve(null),
    opts.messageCount != null
      ? Promise.resolve(opts.messageCount)
      : countChannelMessages(channel),
    collectTicketHumanParticipants(channel, ticket.openerId),
  ]);

  const base = {
    guild,
    channel,
    ticketId: ticket.id,
    openerId: ticket.openerId,
    openerTag,
    claimedByTag: null as string | null,
    status: (ticket.status ?? (closedById ? 'closed' : 'open')) as 'open' | 'closed',
    messageCount,
    closedById,
    closedByTag,
    extraLines,
  };

  const recipients = participantIds.length ? participantIds : [ticket.openerId];

  for (const userId of recipients) {
    if (dmClosedUi) {
      await dmTicketParticipant(
        client,
        userId,
        buildClosedTicketDmPayload({
          ...base,
          htmlFile: cloneAttachment(file),
        }),
        buildTicketRatingSelectPayload(ticket.id),
      );
    } else {
      await dmTicketParticipant(
        client,
        userId,
        buildTranscriptMessagePayload({
          ...base,
          htmlFile: cloneAttachment(file),
        }),
      );
    }
  }

  if (transcriptChannelId) {
    try {
      const logChannel = await guild.channels.fetch(transcriptChannelId).catch(() => null);
      if (logChannel?.isTextBased?.()) {
        await logChannel.send(
          buildTranscriptMessagePayload({
            ...base,
            htmlFile: cloneAttachment(file),
          }),
        );
      }
    } catch {
      // ignore log failures
    }
  }
}
