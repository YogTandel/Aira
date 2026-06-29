import { addSnipe, promoteSentToSnipe, type SnipeData } from '@/utils/snipeCache';

/**
 * Handler for messageDeleteBulk event.
 * Caches each deleted message for the snipe command.
 *
 * For fully-cached messages, we capture all the data directly.
 * For uncached messages (not in discord.js memory), we fall back
 * to our own messageSentCache populated by messageCreate.
 */
export default async function messageDeleteBulkHandler(messages: any, channel: any) {
  try {
    if (!channel?.guild) return;

    // Iterate over the Collection of deleted messages
    const messageList = messages.values ? [...messages.values()] : [];

    for (const message of messageList) {
      try {
        // Uncached message — try our sent cache
        if (!message.author) {
          if (channel.id) {
            promoteSentToSnipe(channel.id, message.id);
          }
          continue;
        }

        if (message.author.bot) continue;

        const hasContent = message.content?.length > 0;
        const hasAttachments = message.attachments?.size > 0;
        const hasStickers = message.stickers?.size > 0;

        if (!hasContent && !hasAttachments && !hasStickers) continue;

        const data: SnipeData = {
          messageId: message.id,
          content: message.content || '',
          authorId: message.author.id,
          authorTag: message.author.tag,
          authorAvatar: message.author.displayAvatarURL({ size: 128 }),
          timestamp: Date.now(),
          channelId: channel.id,
          guildId: channel.guild.id,
          attachments: message.attachments.map((att: any) => ({
            url: att.url,
            name: att.name || 'file',
          })),
        };

        if (hasStickers) {
          const sticker = message.stickers.first();
          if (sticker) {
            const ext = sticker.format === 1 ? 'png' : 'webp';
            data.stickerUrl = `https://media.discordapp.net/stickers/${sticker.id}.${ext}`;
          }
        }

        addSnipe(data);
      } catch {
        // Individual message failures are non-fatal
      }
    }
  } catch {
    // Silently fail
  }
}
