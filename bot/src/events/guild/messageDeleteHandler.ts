import { addSnipe, promoteSentToSnipe, type SnipeData } from '@/utils/snipeCache';

/**
 * Handler for messageDelete event.
 * Caches the deleted message's content, author, attachments, and stickers
 * so the snipe command can retrieve them.
 *
 * NOTE: Only works for messages that were cached in memory.
 * After a bot restart, previously-sent messages won't be in cache,
 * and their delete events won't carry full data.
 *
 * We also check our own `messageSentCache` (populated by messageCreate)
 * so even if Discord.js didn't cache the message, we still have its content.
 */
export default async function messageDeleteHandler(message: any) {
  try {
    // Handle partial/uncached messages — promote from sent cache
    if (!message.author || !message.guild) {
      // Try to find the message in our sent cache
      if (message.channel?.id) {
        promoteSentToSnipe(message.channel.id, message.id);
      }
      return;
    }

    // Only process guild messages
    if (!message.guild) return;

    // Ignore bot messages
    if (message.author.bot) return;

    // Ignore messages with no content, no attachments, and no stickers
    const hasContent = message.content?.length > 0;
    const hasAttachments = message.attachments?.size > 0;
    const hasStickers = message.stickers?.size > 0;

    if (!hasContent && !hasAttachments && !hasStickers) return;

    const data: SnipeData = {
      messageId: message.id,
      content: message.content || '',
      authorId: message.author.id,
      authorTag: message.author.tag,
      authorAvatar: message.author.displayAvatarURL({ size: 128 }),
      timestamp: Date.now(),
      channelId: message.channel.id,
      guildId: message.guild.id,
      attachments: message.attachments.map((att: any) => ({
        url: att.url,
        name: att.name || 'file',
      })),
    };

    // Check for sticker
    if (hasStickers) {
      const sticker = message.stickers.first();
      if (sticker) {
        const ext = sticker.format === 1 ? 'png' : 'webp';
        data.stickerUrl = `https://media.discordapp.net/stickers/${sticker.id}.${ext}`;
      }
    }

    addSnipe(data);
  } catch {
    // Silently fail – snipe cache should never crash the bot
  }
}
