import {
  ActionRowBuilder,
  AttachmentBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { WEBSITE_URL } from '@/commands/utility/invite/utils/links';
import { renderTranscriptCard } from '@/ticket/renderTranscriptCard';

const CARD_NAME = 'ticket_transcript.png';
const ACCENT = 0x5865f2;

export function transcriptShortId(ticketId: string) {
  return ticketId.replace(/-/g, '').slice(0, 8);
}

/** Future website viewer — transcripts will be visible here once the site route is live. */
export function buildTranscriptViewUrl(guildId: string, ticketId: string) {
  return `${WEBSITE_URL}/transcripts/${guildId}-${transcriptShortId(ticketId)}`;
}

export type TranscriptUiInput = {
  guild: { id: string; name: string; iconURL?: (opts?: { size?: number }) => string | null };
  channel: { id: string; name?: string | null };
  ticketId: string;
  openerId: string;
  openerTag: string;
  claimedByTag?: string | null;
  status: 'open' | 'closed';
  messageCount: number;
  htmlFile: AttachmentBuilder;
  closedById?: string;
  closedByTag?: string | null;
  /** Extra lines for staff log (requested by, etc.) */
  extraLines?: string[];
};

export function cloneAttachment(file: AttachmentBuilder) {
  const name = (file as any).name as string | undefined;
  const data = (file as any).attachment ?? (file as any).data;
  if (name && Buffer.isBuffer(data)) return new AttachmentBuilder(data, { name });
  if (name && data) return new AttachmentBuilder(data, { name });
  return file;
}

function guildIconUrl(guild: TranscriptUiInput['guild']) {
  return (
    guild.iconURL?.({ size: 1024 }) ?? 'https://cdn.discordapp.com/embed/avatars/0.png'
  );
}

function buildCardAttachment(input: TranscriptUiInput) {
  const shortId = transcriptShortId(input.ticketId);
  const statusLabel = input.status === 'closed' ? 'Closed Ticket' : 'Open Ticket';
  const stats = `${input.messageCount} msgs • ${statusLabel}`;
  const claimedBy = input.claimedByTag?.trim() || 'Unclaimed';

  const cardBuffer = renderTranscriptCard({
    openedBy: input.openerTag,
    claimedBy,
    ticketId: shortId,
    stats,
    serverName: input.guild.name,
  });

  return new AttachmentBuilder(cardBuffer, { name: CARD_NAME });
}

/** Staff / transcript-channel card (Ticket Transcript + download). */
export function buildTranscriptMessagePayload(input: TranscriptUiInput) {
  const shortId = transcriptShortId(input.ticketId);
  const viewUrl = buildTranscriptViewUrl(input.guild.id, input.ticketId);
  const cardFile = buildCardAttachment(input);
  const htmlName =
    ((input.htmlFile as any).name as string | undefined) ?? `transcript-${shortId}.html`;

  const extra = (input.extraLines ?? []).filter(Boolean);
  const body = [
    `**Ticket Transcript**`,
    ``,
    `> **Ticket:** <#${input.channel.id}>`,
    `> **Creator:** <@${input.openerId}>`,
    `> **Ticket ID:** \`${shortId}\``,
    input.closedById ? `> **Closed by:** <@${input.closedById}>` : null,
    ...extra.map((line) => `> ${line}`),
    ``,
    `> **View Transcript:**`,
    `> ${viewUrl}`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(body))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(guildIconUrl(input.guild))),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: { url: `attachment://${CARD_NAME}` },
      }),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel('View Transcript')
          .setStyle(ButtonStyle.Link)
          .setURL(viewUrl),
      ),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# Download **${htmlName}** attached below for the full chat. Website viewer coming soon on ${WEBSITE_URL}.`,
      ),
    );

  return {
    components: [container],
    files: [cardFile, cloneAttachment(input.htmlFile)],
    flags: MessageFlags.IsComponentsV2 as number,
    allowedMentions: { parse: [] as const },
  };
}

/**
 * Opener DM close card — “Your Ticket Has Been Closed” + summary image
 * (matches ClipWave-style Components V2; no rating embed here).
 */
export function buildClosedTicketDmPayload(input: TranscriptUiInput) {
  const shortId = transcriptShortId(input.ticketId);
  const viewUrl = buildTranscriptViewUrl(input.guild.id, input.ticketId);
  const cardFile = buildCardAttachment(input);
  const closedBy =
    input.closedByTag?.trim() ||
    (input.closedById ? `<@${input.closedById}>` : 'Unknown');

  const body = [
    `**Your Ticket Has Been Closed**`,
    ``,
    `> Your ticket in **${input.guild.name}** has been closed.`,
    ``,
    `> **Ticket ID:** \`${shortId}\``,
    `> **Closed By:** ${closedBy}`,
    ``,
    `> **View Transcript:**`,
    `> ${viewUrl}`,
  ].join('\n');

  const container = new ContainerBuilder()
    .setAccentColor(ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(body))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(guildIconUrl(input.guild))),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: { url: `attachment://${CARD_NAME}` },
      }),
    );

  return {
    components: [container],
    files: [cardFile, cloneAttachment(input.htmlFile)],
    flags: MessageFlags.IsComponentsV2 as number,
    allowedMentions: { parse: [] as const },
  };
}

const RATING_OPTIONS = [
  { label: '⭐ 1 Star', value: '1', description: 'Very poor experience' },
  { label: '⭐⭐ 2 Stars', value: '2', description: 'Poor experience' },
  { label: '⭐⭐⭐ 3 Stars', value: '3', description: 'Average experience' },
  { label: '⭐⭐⭐⭐ 4 Stars', value: '4', description: 'Good experience' },
  { label: '⭐⭐⭐⭐⭐ 5 Stars', value: '5', description: 'Excellent experience' },
] as const;

/** Rating dropdown only — no “How was our support?” embed. */
export function buildTicketRatingSelectPayload(ticketId: string) {
  const select = new StringSelectMenuBuilder()
    .setCustomId(`ticket:rating:${ticketId}`)
    .setPlaceholder('Select your rating...')
    .setMinValues(1)
    .setMaxValues(1)
    .addOptions(
      RATING_OPTIONS.map((opt) => ({
        label: opt.label,
        value: opt.value,
        description: opt.description,
        emoji: '⭐',
      })),
    );

  return {
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)],
  };
}

export function buildTicketRatingThanksPayload(stars: number) {
  const label = '⭐'.repeat(Math.max(1, Math.min(5, stars)));
  return {
    content: `${label} Thanks for rating your support experience (**${stars}/5**)!`,
    components: [],
  };
}
