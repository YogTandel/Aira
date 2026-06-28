import {
  ContainerBuilder,
  TextDisplayBuilder,
  MediaGalleryBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { icons } from '@/utils/icons';
import type { SnipeData } from '@/utils/snipeCache';

/**
 * Build the snipe UI container showing details of a deleted message.
 */
export function buildSnipeUI(snipe: SnipeData): ContainerBuilder {
  const lines: string[] = [];

  // Author info
  lines.push(`> ${icons.user} **${snipe.authorTag}** ─ <t:${Math.floor(snipe.timestamp / 1000)}:R>`);

  // Message content
  if (snipe.content) {
    lines.push(``, snipe.content);
  }

  // Sticker indicator
  if (snipe.stickerUrl) {
    lines.push(``, `> ${icons.info} *Message contained a sticker*`);
  }

  lines.push(``, `-# Use \`snipe 2\`, \`snipe 3\` etc. to see older deleted messages`);

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  // Add media gallery if there are attachments
  if (snipe.attachments.length > 0) {
    const mediaItems = snipe.attachments.map((att) => ({
      media: { url: att.url },
    }));
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(...mediaItems),
    );
  }

  // Add sticker if present
  if (snipe.stickerUrl) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: { url: snipe.stickerUrl },
      }),
    );
  }

  return container;
}

/**
 * Build the empty snipe UI when there are no deleted messages.
 */
export function buildSnipeEmptyUI(): ContainerBuilder {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `${icons.cross} **Nothing to Snipe**`,
        ``,
        `> There are no recently deleted messages in this channel.`,
      ].join('\n'),
    ),
  );
}

/**
 * Build the invalid index UI.
 */
export function buildSnipeIndexErrorUI(total: number): ContainerBuilder {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `${icons.cross} **Invalid Index**`,
        ``,
        `> This channel only has **${total}** deleted message${total === 1 ? '' : 's'} stored.`,
        `> Use \`snipe 1\` through \`snipe ${total}\` to view them.`,
      ].join('\n'),
    ),
  );
}
